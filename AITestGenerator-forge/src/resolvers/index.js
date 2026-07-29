import Resolver from '@forge/resolver';
import sql, { migrationRunner } from '@forge/sql';

const resolver = new Resolver();

// Forge SQL migrations are idempotent (tracked by name), so re-running this
// on every cold start is safe and keeps the schema in sync without a
// separate install/upgrade lifecycle hook. Never edit a previously-shipped
// migration's SQL - append a new v00N migration instead.
// Concurrent cold-start invocations (e.g. the frontend firing listFolders and
// listTestCases in parallel on page load) can race to apply the same
// not-yet-recorded migration and get a duplicate-column/constraint error from
// the SQL engine. Resetting schemaReady on failure lets the next call retry
// - by then the racing invocation's migration is usually recorded, so the
// retry sees it as already applied and succeeds.
let schemaReady;
const runMigrations = () =>
  migrationRunner
    .enqueue(
      'v001_create_test_case',
      `CREATE TABLE IF NOT EXISTS test_case (
        id INT PRIMARY KEY AUTO_INCREMENT,
        project_key VARCHAR(64) NOT NULL,
        name VARCHAR(255) NOT NULL,
        template_type VARCHAR(16) NOT NULL DEFAULT 'CLASSIC',
        status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
        version INT NOT NULL DEFAULT 1,
        requirement_issue_key VARCHAR(32),
        source_system VARCHAR(16) NOT NULL DEFAULT 'NATIVE',
        source_id VARCHAR(64),
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      );`
    )
    .enqueue(
      'v002_create_test_step',
      `CREATE TABLE IF NOT EXISTS test_step (
        id INT PRIMARY KEY AUTO_INCREMENT,
        test_case_id INT NOT NULL,
        step_number INT NOT NULL,
        keyword VARCHAR(8),
        action TEXT NOT NULL,
        expected_result TEXT,
        FOREIGN KEY (test_case_id) REFERENCES test_case(id) ON DELETE CASCADE
      );`
    )
    .enqueue(
      'v003_create_test_folder',
      `CREATE TABLE IF NOT EXISTS test_folder (
        id INT PRIMARY KEY AUTO_INCREMENT,
        project_key VARCHAR(64) NOT NULL,
        parent_id INT,
        name VARCHAR(255) NOT NULL,
        FOREIGN KEY (parent_id) REFERENCES test_folder(id) ON DELETE CASCADE
      );`
    )
    .enqueue(
      'v004_alter_test_case_add_zephyr_fields',
      `ALTER TABLE test_case
        ADD COLUMN folder_id INT,
        ADD COLUMN priority VARCHAR(16) NOT NULL DEFAULT 'MEDIUM',
        ADD COLUMN owner_account_id VARCHAR(128),
        ADD COLUMN labels TEXT;`
    )
    .enqueue(
      'v005_add_test_case_folder_fk',
      `ALTER TABLE test_case
        ADD CONSTRAINT fk_test_case_folder FOREIGN KEY (folder_id) REFERENCES test_folder(id) ON DELETE SET NULL;`
    )
    .run();

const ensureSchema = () => {
  if (!schemaReady) {
    schemaReady = runMigrations().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
};

const insertSteps = async (testCaseId, steps = []) => {
  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index];
    await sql
      .prepare(
        'INSERT INTO test_step (test_case_id, step_number, keyword, action, expected_result) VALUES (?, ?, ?, ?, ?)'
      )
      .bindParams(testCaseId, index + 1, step.keyword || null, step.action, step.expectedResult || '')
      .execute();
  }
};

const getProjectKey = (req) => req.context?.extension?.project?.key;

const toLabelsText = (labels = []) => labels.map((label) => label.trim()).filter(Boolean).join(',');
const fromLabelsText = (labelsText) => (labelsText ? labelsText.split(',').filter(Boolean) : []);

resolver.define('listFolders', async (req) => {
  await ensureSchema();
  const projectKey = getProjectKey(req);
  const result = await sql
    .prepare('SELECT * FROM test_folder WHERE project_key = ? ORDER BY name ASC')
    .bindParams(projectKey)
    .execute();
  return result.rows;
});

resolver.define('createFolder', async (req) => {
  await ensureSchema();
  const { name, parentId } = req.payload;
  const projectKey = getProjectKey(req);
  const insertResult = await sql
    .prepare('INSERT INTO test_folder (project_key, parent_id, name) VALUES (?, ?, ?)')
    .bindParams(projectKey, parentId || null, name)
    .execute();
  return { id: insertResult.rows.insertId };
});

resolver.define('deleteFolder', async (req) => {
  await ensureSchema();
  const { id } = req.payload;
  await sql.prepare('DELETE FROM test_folder WHERE id = ?').bindParams(id).execute();
  return { id };
});

resolver.define('listTestCases', async (req) => {
  await ensureSchema();
  const projectKey = getProjectKey(req);
  const { folderId } = req.payload || {};
  const result = folderId
    ? await sql
        .prepare('SELECT * FROM test_case WHERE project_key = ? AND folder_id = ? ORDER BY updated_at DESC')
        .bindParams(projectKey, folderId)
        .execute()
    : await sql
        .prepare('SELECT * FROM test_case WHERE project_key = ? ORDER BY updated_at DESC')
        .bindParams(projectKey)
        .execute();
  return result.rows;
});

resolver.define('getTestCase', async (req) => {
  await ensureSchema();
  const { id } = req.payload;
  const testCaseResult = await sql.prepare('SELECT * FROM test_case WHERE id = ?').bindParams(id).execute();
  const stepsResult = await sql
    .prepare('SELECT * FROM test_step WHERE test_case_id = ? ORDER BY step_number ASC')
    .bindParams(id)
    .execute();
  const testCase = testCaseResult.rows[0];
  return { ...testCase, labels: fromLabelsText(testCase.labels), steps: stepsResult.rows };
});

resolver.define('createTestCase', async (req) => {
  await ensureSchema();
  const { name, templateType, requirementIssueKey, folderId, priority, ownerAccountId, labels, steps } =
    req.payload;
  const projectKey = getProjectKey(req);
  const insertResult = await sql
    .prepare(
      `INSERT INTO test_case
        (project_key, name, template_type, requirement_issue_key, folder_id, priority, owner_account_id, labels)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bindParams(
      projectKey,
      name,
      templateType,
      requirementIssueKey || null,
      folderId || null,
      priority || 'MEDIUM',
      ownerAccountId || null,
      toLabelsText(labels)
    )
    .execute();
  const testCaseId = insertResult.rows.insertId;
  await insertSteps(testCaseId, steps);
  return { id: testCaseId };
});

resolver.define('updateTestCase', async (req) => {
  await ensureSchema();
  const { id, name, templateType, status, requirementIssueKey, priority, ownerAccountId, labels, steps } =
    req.payload;
  await sql
    .prepare(
      `UPDATE test_case
       SET name = ?, template_type = ?, status = ?, requirement_issue_key = ?,
           priority = ?, owner_account_id = ?, labels = ?, version = version + 1
       WHERE id = ?`
    )
    .bindParams(
      name,
      templateType,
      status,
      requirementIssueKey || null,
      priority || 'MEDIUM',
      ownerAccountId || null,
      toLabelsText(labels),
      id
    )
    .execute();
  await sql.prepare('DELETE FROM test_step WHERE test_case_id = ?').bindParams(id).execute();
  await insertSteps(id, steps);
  return { id };
});

resolver.define('deleteTestCase', async (req) => {
  await ensureSchema();
  const { id } = req.payload;
  await sql.prepare('DELETE FROM test_case WHERE id = ?').bindParams(id).execute();
  return { id };
});

export const handler = resolver.getDefinitions();
