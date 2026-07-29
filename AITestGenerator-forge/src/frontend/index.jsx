import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  ButtonGroup,
  DynamicTable,
  EmptyState,
  Heading,
  Icon,
  Inline,
  Label,
  Lozenge,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTransition,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Tag,
  TagGroup,
  Text,
  TextArea,
  Textfield,
  User,
  UserPicker,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const TEMPLATE_TYPE_OPTIONS = [
  { label: 'Classic', value: 'CLASSIC' },
  { label: 'BDD', value: 'BDD' },
];

const STATUS_OPTIONS = [
  { label: 'Draft', value: 'DRAFT' },
  { label: 'Ready', value: 'READY' },
  { label: 'Archived', value: 'ARCHIVED' },
];

const PRIORITY_OPTIONS = [
  { label: 'Low', value: 'LOW' },
  { label: 'Medium', value: 'MEDIUM' },
  { label: 'High', value: 'HIGH' },
  { label: 'Critical', value: 'CRITICAL' },
];

const KEYWORD_OPTIONS = [
  { label: 'Given', value: 'GIVEN' },
  { label: 'When', value: 'WHEN' },
  { label: 'Then', value: 'THEN' },
  { label: 'And', value: 'AND' },
];

const STEP_KEYWORD_BACKGROUND = {
  GIVEN: 'color.background.accent.blue.subtlest',
  WHEN: 'color.background.accent.purple.subtlest',
  THEN: 'color.background.accent.green.subtlest',
  AND: 'color.background.accent.gray.subtlest',
};

const PRIORITY_APPEARANCE = {
  LOW: 'success',
  MEDIUM: 'moved',
  HIGH: 'warning',
  CRITICAL: 'danger',
};

const PRIORITY_RANK = { LOW: 0, MEDIUM: 1, HIGH: 2, CRITICAL: 3 };

const findOption = (options, value) => options.find((option) => option.value === value) || null;

const emptyStep = () => ({ keyword: 'GIVEN', action: '', expectedResult: '' });

const blankForm = (folderId) => ({
  name: '',
  templateType: 'CLASSIC',
  status: 'DRAFT',
  requirementIssueKey: '',
  priority: 'MEDIUM',
  ownerAccountId: '',
  labelsText: '',
  folderId: folderId || null,
  steps: [emptyStep()],
});

const toFormState = (testCase) => ({
  id: testCase.id,
  name: testCase.name,
  templateType: testCase.template_type,
  status: testCase.status,
  requirementIssueKey: testCase.requirement_issue_key || '',
  priority: testCase.priority || 'MEDIUM',
  ownerAccountId: testCase.owner_account_id || '',
  labelsText: (testCase.labels || []).join(', '),
  folderId: testCase.folder_id,
  steps:
    testCase.steps && testCase.steps.length > 0
      ? testCase.steps.map((step) => ({
          keyword: step.keyword || 'GIVEN',
          action: step.action,
          expectedResult: step.expected_result || '',
        }))
      : [emptyStep()],
});

const StatusLozenge = ({ status }) => {
  const appearance = status === 'READY' ? 'success' : status === 'ARCHIVED' ? 'removed' : 'inprogress';
  return <Lozenge appearance={appearance}>{status}</Lozenge>;
};

const TemplateLozenge = ({ templateType }) => (
  <Lozenge appearance={templateType === 'BDD' ? 'discovery' : 'information'}>{templateType}</Lozenge>
);

const PriorityLozenge = ({ priority }) => (
  <Lozenge appearance={PRIORITY_APPEARANCE[priority] || 'default'}>{priority}</Lozenge>
);

const TestCaseForm = ({ initialState, onCancel, onSubmit, isSaving }) => {
  const [form, setForm] = useState(initialState);
  const isBdd = form.templateType === 'BDD';

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const updateStep = (index, field, value) => {
    setForm((prev) => {
      const steps = prev.steps.map((step, i) => (i === index ? { ...step, [field]: value } : step));
      return { ...prev, steps };
    });
  };

  const addStep = () => setForm((prev) => ({ ...prev, steps: [...prev.steps, emptyStep()] }));

  const removeStep = (index) =>
    setForm((prev) => ({ ...prev, steps: prev.steps.filter((_, i) => i !== index) }));

  const isValid =
    form.name.trim().length > 0 && form.steps.every((step) => step.action.trim().length > 0);

  const handleSubmit = () => {
    onSubmit({
      ...form,
      labels: form.labelsText
        .split(',')
        .map((label) => label.trim())
        .filter(Boolean),
    });
  };

  return (
    <Stack space="space.200">
      <Label labelFor="tc-name">Name</Label>
      <Textfield
        id="tc-name"
        value={form.name}
        onChange={(e) => updateField('name', e.target.value)}
        placeholder="e.g. Login with valid credentials"
      />
      <Inline space="space.200">
        <Stack space="space.100">
          <Label labelFor="tc-template">Template</Label>
          <Select
            inputId="tc-template"
            options={TEMPLATE_TYPE_OPTIONS}
            value={findOption(TEMPLATE_TYPE_OPTIONS, form.templateType)}
            onChange={(option) => updateField('templateType', option.value)}
          />
        </Stack>
        <Stack space="space.100">
          <Label labelFor="tc-priority">Priority</Label>
          <Select
            inputId="tc-priority"
            options={PRIORITY_OPTIONS}
            value={findOption(PRIORITY_OPTIONS, form.priority)}
            onChange={(option) => updateField('priority', option.value)}
          />
        </Stack>
        {initialState.id && (
          <Stack space="space.100">
            <Label labelFor="tc-status">Status</Label>
            <Select
              inputId="tc-status"
              options={STATUS_OPTIONS}
              value={findOption(STATUS_OPTIONS, form.status)}
              onChange={(option) => updateField('status', option.value)}
            />
          </Stack>
        )}
      </Inline>
      <UserPicker
        label="Owner"
        name="tc-owner"
        placeholder="Search for a user"
        defaultValue={form.ownerAccountId || undefined}
        onChange={(user) => updateField('ownerAccountId', user?.id || '')}
      />
      <Label labelFor="tc-labels">Labels (comma-separated)</Label>
      <Textfield
        id="tc-labels"
        value={form.labelsText}
        onChange={(e) => updateField('labelsText', e.target.value)}
        placeholder="e.g. smoke, regression"
      />
      <Label labelFor="tc-requirement">Linked Jira issue (optional)</Label>
      <Textfield
        id="tc-requirement"
        value={form.requirementIssueKey}
        onChange={(e) => updateField('requirementIssueKey', e.target.value)}
        placeholder="e.g. PROJ-123"
      />
      <Text>Steps</Text>
      <Stack space="space.150">
        {form.steps.map((step, index) => (
          <Box
            key={index}
            padding="space.150"
            backgroundColor={isBdd ? STEP_KEYWORD_BACKGROUND[step.keyword] : 'elevation.surface.sunken'}
          >
            <Stack space="space.100">
              <Inline space="space.100" alignBlock="center">
                {isBdd && (
                  <>
                    <Label labelFor={`tc-step-keyword-${index}`}>Keyword</Label>
                    <Select
                      inputId={`tc-step-keyword-${index}`}
                      options={KEYWORD_OPTIONS}
                      value={findOption(KEYWORD_OPTIONS, step.keyword)}
                      onChange={(option) => updateStep(index, 'keyword', option.value)}
                    />
                  </>
                )}
                <Text>Step {index + 1}</Text>
              </Inline>
              <Label labelFor={`tc-step-action-${index}`}>Action</Label>
              <TextArea
                id={`tc-step-action-${index}`}
                value={step.action}
                onChange={(e) => updateStep(index, 'action', e.target.value)}
              />
              <Label labelFor={`tc-step-expected-${index}`}>Expected result</Label>
              <TextArea
                id={`tc-step-expected-${index}`}
                value={step.expectedResult}
                onChange={(e) => updateStep(index, 'expectedResult', e.target.value)}
              />
              <Button appearance="subtle" onClick={() => removeStep(index)} isDisabled={form.steps.length === 1}>
                Remove step
              </Button>
            </Stack>
          </Box>
        ))}
        <Button onClick={addStep}>Add step</Button>
      </Stack>
      <ButtonGroup>
        <Button appearance="primary" isDisabled={!isValid || isSaving} onClick={handleSubmit}>
          {isSaving ? 'Saving...' : 'Save'}
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </ButtonGroup>
    </Stack>
  );
};

const TestCaseDetail = ({ testCase, onEdit, onDelete, onBack }) => (
  <Stack space="space.200">
    <Inline spread="space-between" alignBlock="center">
      <Button appearance="subtle" iconBefore="arrow-left" onClick={onBack}>
        Back to list
      </Button>
      <ButtonGroup>
        <Button iconBefore="edit" onClick={onEdit}>
          Edit
        </Button>
        <Button iconBefore="trash" appearance="danger" onClick={onDelete}>
          Delete
        </Button>
      </ButtonGroup>
    </Inline>
    <Heading size="large">{testCase.name}</Heading>
    <Inline space="space.100">
      <TemplateLozenge templateType={testCase.template_type} />
      <StatusLozenge status={testCase.status} />
      <PriorityLozenge priority={testCase.priority} />
    </Inline>
    <Inline space="space.400">
      <Stack space="space.050">
        <Text>Owner</Text>
        {testCase.owner_account_id ? <User accountId={testCase.owner_account_id} /> : <Text>Unassigned</Text>}
      </Stack>
      <Stack space="space.050">
        <Text>Requirement</Text>
        <Text>{testCase.requirement_issue_key || '—'}</Text>
      </Stack>
    </Inline>
    {testCase.labels && testCase.labels.length > 0 && (
      <TagGroup>
        {testCase.labels.map((label) => (
          <Tag key={label} text={label} />
        ))}
      </TagGroup>
    )}
    <Text>Steps</Text>
    <Stack space="space.100">
      {testCase.steps.map((step, index) => (
        <Box
          key={step.id || index}
          padding="space.150"
          backgroundColor={step.keyword ? STEP_KEYWORD_BACKGROUND[step.keyword] : 'elevation.surface.sunken'}
        >
          <Stack space="space.050">
            <Text>
              {step.keyword ? `${step.keyword} ` : `Step ${index + 1}: `}
              {step.action}
            </Text>
            {step.expected_result && <Text>Expected: {step.expected_result}</Text>}
          </Stack>
        </Box>
      ))}
    </Stack>
  </Stack>
);

const buildFolderTree = (folders) => {
  const byParent = new Map();
  folders.forEach((folder) => {
    const parentId = folder.parent_id || null;
    if (!byParent.has(parentId)) byParent.set(parentId, []);
    byParent.get(parentId).push(folder);
  });
  const attachChildren = (folder) => ({ ...folder, children: (byParent.get(folder.id) || []).map(attachChildren) });
  return (byParent.get(null) || []).map(attachChildren);
};

const FolderNode = ({ folder, depth, selectedFolderId, onSelect, onDelete }) => (
  <Stack space="space.025">
    <Inline space="space.050" alignBlock="center">
      <Button
        appearance="subtle"
        isSelected={selectedFolderId === folder.id}
        iconBefore="folder"
        onClick={() => onSelect(folder.id)}
      >
        {`${'  '.repeat(depth)}${folder.name}`}
      </Button>
      <Button appearance="subtle" iconBefore="trash" onClick={() => onDelete(folder.id)}>
        {''}
      </Button>
    </Inline>
    {folder.children.map((child) => (
      <FolderNode
        key={child.id}
        folder={child}
        depth={depth + 1}
        selectedFolderId={selectedFolderId}
        onSelect={onSelect}
        onDelete={onDelete}
      />
    ))}
  </Stack>
);

const FolderTree = ({ folders, selectedFolderId, onSelect, onCreate, onDelete }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const tree = useMemo(() => buildFolderTree(folders), [folders]);

  const submitNewFolder = () => {
    if (!newFolderName.trim()) return;
    onCreate(newFolderName.trim());
    setNewFolderName('');
    setIsAdding(false);
  };

  return (
    <Stack space="space.150">
      <Heading size="small">Folders</Heading>
      <Button
        appearance="subtle"
        isSelected={selectedFolderId === null}
        iconBefore="folder"
        onClick={() => onSelect(null)}
      >
        All Test Cases
      </Button>
      {tree.map((folder) => (
        <FolderNode
          key={folder.id}
          folder={folder}
          depth={0}
          selectedFolderId={selectedFolderId}
          onSelect={onSelect}
          onDelete={onDelete}
        />
      ))}
      {isAdding ? (
        <Stack space="space.100">
          <Textfield
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Folder name"
            autoFocus
          />
          <ButtonGroup>
            <Button appearance="primary" onClick={submitNewFolder}>
              Add
            </Button>
            <Button onClick={() => setIsAdding(false)}>Cancel</Button>
          </ButtonGroup>
        </Stack>
      ) : (
        <Button iconBefore="add" appearance="subtle" onClick={() => setIsAdding(true)}>
          New folder
        </Button>
      )}
    </Stack>
  );
};

const App = () => {
  const [folders, setFolders] = useState([]);
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [testCases, setTestCases] = useState(null);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // view: 'list' | 'detail' | 'form'
  const [view, setView] = useState('list');
  const [formMode, setFormMode] = useState('create'); // 'create' | 'edit'
  const [activeForm, setActiveForm] = useState(null);
  const [detailTestCase, setDetailTestCase] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadFolders = useCallback(() => {
    // On first load, this can race with loadTestCases to apply the same
    // not-yet-recorded Forge SQL migration and fail transiently - one retry
    // is enough since the migration is recorded by the time this runs again.
    invoke('listFolders')
      .then(setFolders)
      .catch(() => invoke('listFolders').then(setFolders).catch(() => setError('Failed to load folders.')));
  }, []);

  const loadTestCases = useCallback((folderId) => {
    const payload = { folderId: folderId || undefined };
    invoke('listTestCases', payload)
      .then(setTestCases)
      .catch(() =>
        invoke('listTestCases', payload)
          .then(setTestCases)
          .catch(() => setError('Failed to load test cases.'))
      );
  }, []);

  useEffect(() => {
    loadFolders();
  }, [loadFolders]);

  useEffect(() => {
    setTestCases(null);
    loadTestCases(selectedFolderId);
  }, [selectedFolderId, loadTestCases]);

  const handleSelectFolder = (folderId) => {
    setSelectedFolderId(folderId);
    setView('list');
  };

  const handleCreateFolder = (name) => {
    invoke('createFolder', { name, parentId: selectedFolderId })
      .then(loadFolders)
      .catch(() => setError('Failed to create folder.'));
  };

  const handleDeleteFolder = (id) => {
    invoke('deleteFolder', { id })
      .then(() => {
        if (selectedFolderId === id) setSelectedFolderId(null);
        loadFolders();
        loadTestCases(selectedFolderId === id ? null : selectedFolderId);
      })
      .catch(() => setError('Failed to delete folder.'));
  };

  const openCreateForm = () => {
    setActiveForm(blankForm(selectedFolderId));
    setFormMode('create');
    setView('form');
  };

  const openDetail = (id) => {
    invoke('getTestCase', { id })
      .then((testCase) => {
        setDetailTestCase(testCase);
        setView('detail');
      })
      .catch(() => setError('Failed to load test case.'));
  };

  const openEditForm = () => {
    setActiveForm(toFormState(detailTestCase));
    setFormMode('edit');
    setView('form');
  };

  const backToList = () => {
    setView('list');
    setActiveForm(null);
    setDetailTestCase(null);
    loadTestCases(selectedFolderId);
  };

  const handleSubmit = (form) => {
    setIsSaving(true);
    const payload = {
      name: form.name,
      templateType: form.templateType,
      status: form.status,
      requirementIssueKey: form.requirementIssueKey,
      priority: form.priority,
      ownerAccountId: form.ownerAccountId,
      labels: form.labels,
      folderId: form.folderId,
      steps: form.steps,
    };
    const request =
      formMode === 'edit' ? invoke('updateTestCase', { id: form.id, ...payload }) : invoke('createTestCase', payload);

    request
      .then(() => backToList())
      .catch(() => setError('Failed to save test case.'))
      .finally(() => setIsSaving(false));
  };

  const handleDelete = (id) => {
    invoke('deleteTestCase', { id })
      .then(() => {
        setDeletingId(null);
        backToList();
      })
      .catch(() => setError('Failed to delete test case.'));
  };

  const visibleTestCases = useMemo(() => {
    if (!testCases) return [];
    const term = searchTerm.trim().toLowerCase();
    if (!term) return testCases;
    return testCases.filter((testCase) => testCase.name.toLowerCase().includes(term));
  }, [testCases, searchTerm]);

  const head = {
    cells: [
      { key: 'name', content: 'Name', isSortable: true },
      { key: 'template', content: 'Template', isSortable: true },
      { key: 'priority', content: 'Priority', isSortable: true },
      { key: 'status', content: 'Status', isSortable: true },
      { key: 'actions', content: 'Actions' },
    ],
  };

  const rows = visibleTestCases.map((testCase) => ({
    key: String(testCase.id),
    cells: [
      { key: testCase.name, content: <Text>{testCase.name}</Text> },
      { key: testCase.template_type, content: <TemplateLozenge templateType={testCase.template_type} /> },
      { key: PRIORITY_RANK[testCase.priority] ?? 1, content: <PriorityLozenge priority={testCase.priority} /> },
      { key: testCase.status, content: <StatusLozenge status={testCase.status} /> },
      {
        content: (
          <ButtonGroup>
            <Button onClick={() => openDetail(testCase.id)}>View</Button>
            <Button iconBefore="trash" appearance="danger" onClick={() => setDeletingId(testCase.id)}>
              Delete
            </Button>
          </ButtonGroup>
        ),
      },
    ],
  }));

  return (
    <Stack space="space.200">
      <Heading size="large">Test Cases</Heading>
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}

      <Inline space="space.400" alignBlock="start" shouldWrap>
        <Box padding="space.100">
          <FolderTree
            folders={folders}
            selectedFolderId={selectedFolderId}
            onSelect={handleSelectFolder}
            onCreate={handleCreateFolder}
            onDelete={handleDeleteFolder}
          />
        </Box>

        <Box padding="space.100">
          {view === 'list' && (
            <Stack space="space.150">
              <Inline spread="space-between" alignBlock="center">
                <Textfield
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name"
                  elemBeforeInput={<Icon glyph="search" label="" size="small" />}
                />
                <Button iconBefore="add" appearance="primary" onClick={openCreateForm}>
                  New Test Case
                </Button>
              </Inline>

              {testCases === null && <Spinner size="large" />}

              {testCases !== null && testCases.length === 0 && (
                <EmptyState
                  header="No test cases yet"
                  description="Create your first test case to get started."
                  primaryAction={
                    <Button appearance="primary" onClick={openCreateForm}>
                      New Test Case
                    </Button>
                  }
                />
              )}

              {testCases !== null &&
                testCases.length > 0 &&
                (visibleTestCases.length === 0 ? (
                  <SectionMessage appearance="information">
                    <Text>No test cases match "{searchTerm}".</Text>
                  </SectionMessage>
                ) : (
                  <DynamicTable head={head} rows={rows} defaultSortKey="name" defaultSortOrder="ASC" />
                ))}
            </Stack>
          )}

          {view === 'detail' && detailTestCase && (
            <TestCaseDetail
              testCase={detailTestCase}
              onEdit={openEditForm}
              onDelete={() => setDeletingId(detailTestCase.id)}
              onBack={backToList}
            />
          )}

          {view === 'form' && activeForm && (
            <Stack space="space.200">
              <Heading size="medium">{formMode === 'edit' ? 'Edit Test Case' : 'New Test Case'}</Heading>
              <TestCaseForm
                initialState={activeForm}
                onCancel={backToList}
                onSubmit={handleSubmit}
                isSaving={isSaving}
              />
            </Stack>
          )}
        </Box>
      </Inline>

      <ModalTransition>
        {deletingId && (
          <Modal onClose={() => setDeletingId(null)}>
            <ModalHeader>
              <ModalTitle>Delete test case?</ModalTitle>
            </ModalHeader>
            <ModalBody>
              <Text>This cannot be undone.</Text>
            </ModalBody>
            <ModalFooter>
              <Button onClick={() => setDeletingId(null)}>Cancel</Button>
              <Button iconBefore="trash" appearance="danger" onClick={() => handleDelete(deletingId)}>
                Delete
              </Button>
            </ModalFooter>
          </Modal>
        )}
      </ModalTransition>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
