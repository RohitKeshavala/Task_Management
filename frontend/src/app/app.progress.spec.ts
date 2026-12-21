import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { App } from './app';
import { Project, Tag, Task } from './models/taskflow.model';

const API_URL = 'http://localhost:3000/api';

const mockTag: Tag = {
  id: 'tag-1',
  name: 'Backend',
  color: '#3b82f6',
  createdAt: '2025-01-01T00:00:00.000Z',
};

const mockProject: Project = {
  id: 'proj-1',
  name: 'Alpha Project',
  description: 'Project for progress bar tests',
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
};

const secondProject: Project = {
  id: 'proj-2',
  name: 'Beta Project',
  description: 'Second project',
  createdAt: '2025-01-02T00:00:00.000Z',
  updatedAt: '2025-01-02T00:00:00.000Z',
};

function makeTask(overrides: Partial<Task> & Pick<Task, 'id' | 'title' | 'status'>): Task {
  return {
    projectId: mockProject.id,
    description: '',
    priority: 'MEDIUM',
    dueDate: null,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    tags: [],
    ...overrides,
  };
}

describe('App project completion progress bar', () => {
  let fixture: ComponentFixture<App>;
  let component: App;
  let httpMock: HttpTestingController;

  function initWithTasks(initialTasks: Task[], projects: Project[] = [mockProject]): void {
    fixture.detectChanges();
    httpMock.expectOne(`${API_URL}/projects`).flush(projects);
    httpMock.expectOne(`${API_URL}/tags`).flush([mockTag]);
    if (projects.length > 0) {
      httpMock.expectOne(`${API_URL}/tasks?projectId=${projects[0].id}`).flush(initialTasks);
    }
    fixture.detectChanges();
  }

  function getProgressBar(): HTMLElement {
    return fixture.nativeElement.querySelector('[role="progressbar"]') as HTMLElement;
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    fixture.destroy();
    localStorage.clear();
  });

  it('should display 0% and avoid NaN for an empty project', () => {
    initWithTasks([]);

    expect(component.completionPercentage()).toBe(0);
    const progressBar = getProgressBar();
    expect(progressBar).toBeTruthy();
    expect(progressBar.getAttribute('aria-valuenow')).toBe('0');
    expect(progressBar.getAttribute('aria-valuemin')).toBe('0');
    expect(progressBar.getAttribute('aria-valuemax')).toBe('100');

    const fill = progressBar.querySelector('.project-progress-fill') as HTMLElement;
    expect(fill.style.width).toBe('0%');
    expect(fill.classList.contains('complete')).toBe(false);

    const pill = fixture.nativeElement.querySelector('.stat-progress') as HTMLElement;
    expect(pill.textContent?.trim()).toBe('0% Complete');
  });

  it('should display 0% when tasks exist but none are DONE', () => {
    initWithTasks([
      makeTask({ id: 't1', title: 'Task 1', status: 'TODO' }),
      makeTask({ id: 't2', title: 'Task 2', status: 'IN_PROGRESS' }),
    ]);

    expect(component.completionPercentage()).toBe(0);
    const progressBar = getProgressBar();
    expect(progressBar.getAttribute('aria-valuenow')).toBe('0');
    const fill = progressBar.querySelector('.project-progress-fill') as HTMLElement;
    expect(fill.style.width).toBe('0%');
  });

  it('should round partial completion percentages accurately', () => {
    initWithTasks([
      makeTask({ id: 't1', title: 'Task 1', status: 'DONE' }),
      makeTask({ id: 't2', title: 'Task 2', status: 'TODO' }),
      makeTask({ id: 't3', title: 'Task 3', status: 'IN_PROGRESS' }),
    ]);

    expect(component.completionPercentage()).toBe(33);
    let progressBar = getProgressBar();
    expect(progressBar.getAttribute('aria-valuenow')).toBe('33');
    let fill = progressBar.querySelector('.project-progress-fill') as HTMLElement;
    expect(fill.style.width).toBe('33%');

    component.loadTasks();
    httpMock.expectOne(`${API_URL}/tasks?projectId=${mockProject.id}`).flush([
      makeTask({ id: 't1', title: 'Task 1', status: 'DONE' }),
      makeTask({ id: 't2', title: 'Task 2', status: 'DONE' }),
      makeTask({ id: 't3', title: 'Task 3', status: 'TODO' }),
    ]);
    fixture.detectChanges();

    expect(component.completionPercentage()).toBe(67);
    progressBar = getProgressBar();
    expect(progressBar.getAttribute('aria-valuenow')).toBe('67');
    fill = progressBar.querySelector('.project-progress-fill') as HTMLElement;
    expect(fill.style.width).toBe('67%');
  });

  it('should display 100% and apply complete styling when all tasks are DONE', () => {
    initWithTasks([
      makeTask({ id: 't1', title: 'Task 1', status: 'DONE' }),
      makeTask({ id: 't2', title: 'Task 2', status: 'DONE' }),
    ]);

    expect(component.completionPercentage()).toBe(100);
    const progressBar = getProgressBar();
    expect(progressBar.getAttribute('aria-valuenow')).toBe('100');

    const fill = progressBar.querySelector('.project-progress-fill') as HTMLElement;
    expect(fill.style.width).toBe('100%');
    expect(fill.classList.contains('complete')).toBe(true);

    const pill = fixture.nativeElement.querySelector('.stat-progress') as HTMLElement;
    expect(pill.textContent?.trim()).toBe('100% Complete');
  });

  it('should remain unaffected when search filter is active', () => {
    initWithTasks([
      makeTask({ id: 't1', title: 'Finish API', status: 'DONE' }),
      makeTask({ id: 't2', title: 'Write docs', status: 'TODO' }),
      makeTask({ id: 't3', title: 'Deploy app', status: 'TODO' }),
    ]);

    component.onSearchInput('Finish API');
    fixture.detectChanges();

    expect(component.filteredTasks().length).toBe(1);
    expect(component.completionPercentage()).toBe(33);
    expect(getProgressBar().getAttribute('aria-valuenow')).toBe('33');
  });

  it('should remain unaffected when priority filter is active', () => {
    const allTasks = [
      makeTask({ id: 't1', title: 'Urgent done', status: 'DONE', priority: 'HIGH' }),
      makeTask({ id: 't2', title: 'Normal todo', status: 'TODO', priority: 'LOW' }),
      makeTask({ id: 't3', title: 'Another todo', status: 'TODO', priority: 'MEDIUM' }),
    ];
    initWithTasks(allTasks);

    component.setPriorityFilter('HIGH');
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}&priority=HIGH`)
      .flush([allTasks[0]]);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}`)
      .flush(allTasks);
    fixture.detectChanges();

    expect(component.tasks().length).toBe(1);
    expect(component.completionPercentage()).toBe(33);
    expect(getProgressBar().getAttribute('aria-valuenow')).toBe('33');
  });

  it('should remain unaffected when tag filter is active and update reactively on reload', () => {
    const initialTasks = [
      makeTask({ id: 't1', title: 'Tagged done', status: 'DONE', tags: [mockTag] }),
      makeTask({ id: 't2', title: 'Untagged todo', status: 'TODO', tags: [] }),
      makeTask({ id: 't3', title: 'Untagged todo 2', status: 'TODO', tags: [] }),
    ];
    initWithTasks(initialTasks);

    component.setTagFilter(mockTag.id);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}&tagId=${mockTag.id}`)
      .flush([initialTasks[0]]);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}`)
      .flush(initialTasks);
    fixture.detectChanges();

    expect(component.tasks().length).toBe(1);
    expect(component.completionPercentage()).toBe(33);

    const updatedTasks = [
      initialTasks[0],
      makeTask({ id: 't2', title: 'Untagged todo', status: 'DONE', tags: [] }),
      initialTasks[2],
    ];
    component.loadTasks();
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}&tagId=${mockTag.id}`)
      .flush([initialTasks[0]]);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}`)
      .flush(updatedTasks);
    fixture.detectChanges();

    expect(component.completionPercentage()).toBe(67);
    expect(getProgressBar().getAttribute('aria-valuenow')).toBe('67');
  });

  it('should reset completion percentage when switching projects', () => {
    initWithTasks(
      [
        makeTask({ id: 't1', title: 'Done 1', status: 'DONE' }),
        makeTask({ id: 't2', title: 'Done 2', status: 'DONE' }),
      ],
      [mockProject, secondProject]
    );
    expect(component.completionPercentage()).toBe(100);

    component.onProjectChange(secondProject.id);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${secondProject.id}`)
      .flush([makeTask({ id: 't3', projectId: secondProject.id, title: 'New todo', status: 'TODO' })]);
    fixture.detectChanges();

    expect(component.completionPercentage()).toBe(0);
    expect(getProgressBar().getAttribute('aria-valuenow')).toBe('0');
  });

  it('should update completionPercentage when creating a matching task while priority filter is active', () => {
    const allTasks = [
      makeTask({ id: 't1', title: 'Urgent done', status: 'DONE', priority: 'HIGH' }),
      makeTask({ id: 't2', title: 'Normal todo', status: 'TODO', priority: 'LOW' }),
      makeTask({ id: 't3', title: 'Another todo', status: 'TODO', priority: 'MEDIUM' }),
    ];
    initWithTasks(allTasks);

    component.setPriorityFilter('HIGH');
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}&priority=HIGH`)
      .flush([allTasks[0]]);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}`)
      .flush(allTasks);
    fixture.detectChanges();

    expect(component.completionPercentage()).toBe(33);

    const created = makeTask({ id: 't4', title: 'New urgent task', status: 'TODO', priority: 'HIGH' });
    component.newTaskTitle.set('New urgent task');
    component.newTaskPriority.set('HIGH');
    component.newTaskDueDate.set('');
    component.selectedTagIds.set([]);
    component.createTask();

    httpMock
      .expectOne(req => req.method === 'POST' && req.url.endsWith('/tasks'))
      .flush(created);
    fixture.detectChanges();

    expect(component.tasks().length).toBe(2);
    expect(component.completionPercentage()).toBe(25);
    expect(getProgressBar().getAttribute('aria-valuenow')).toBe('25');
  });

  it('should update completionPercentage on status change and rollback while tag filter is active', () => {
    const initialTasks = [
      makeTask({ id: 't1', title: 'Tagged done', status: 'DONE', tags: [mockTag] }),
      makeTask({ id: 't2', title: 'Untagged todo', status: 'TODO', tags: [] }),
      makeTask({ id: 't3', title: 'Untagged todo 2', status: 'TODO', tags: [] }),
    ];
    initWithTasks(initialTasks);

    component.setTagFilter(mockTag.id);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}&tagId=${mockTag.id}`)
      .flush([initialTasks[0]]);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}`)
      .flush(initialTasks);
    fixture.detectChanges();

    expect(component.completionPercentage()).toBe(33);

    component.updateStatus(initialTasks[0], 'TODO');
    fixture.detectChanges();
    expect(component.completionPercentage()).toBe(0);

    const todoTask = { ...initialTasks[0], status: 'TODO' as const };
    httpMock
      .expectOne(req => req.url.includes(`/tasks/${initialTasks[0].id}`) && (req.method === 'PATCH' || req.method === 'PUT'))
      .flush(todoTask);
    fixture.detectChanges();

    expect(component.completionPercentage()).toBe(0);
    expect(getProgressBar().getAttribute('aria-valuenow')).toBe('0');

    component.updateStatus(todoTask, 'DONE');
    fixture.detectChanges();
    expect(component.completionPercentage()).toBe(33);

    httpMock
      .expectOne(req => req.url.includes(`/tasks/${todoTask.id}`) && (req.method === 'PATCH' || req.method === 'PUT'))
      .flush({ message: 'Blocked' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(component.completionPercentage()).toBe(0);
    expect(getProgressBar().getAttribute('aria-valuenow')).toBe('0');
  });

  it('should update completionPercentage when deleting a task while tag filter is active', () => {
    const initialTasks = [
      makeTask({ id: 't1', title: 'Tagged done', status: 'DONE', tags: [mockTag] }),
      makeTask({ id: 't2', title: 'Tagged todo', status: 'TODO', tags: [mockTag] }),
      makeTask({ id: 't3', title: 'Untagged todo', status: 'TODO', tags: [] }),
    ];
    initWithTasks(initialTasks);

    component.setTagFilter(mockTag.id);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}&tagId=${mockTag.id}`)
      .flush([initialTasks[0], initialTasks[1]]);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}`)
      .flush(initialTasks);
    fixture.detectChanges();

    expect(component.completionPercentage()).toBe(33);

    component.confirmDialog.set({
      type: 'task',
      id: initialTasks[1].id,
      title: 'Delete Task',
      itemName: initialTasks[1].title,
      message: 'Confirm deletion',
      confirmButtonText: 'Delete Task',
      isProcessing: false,
    });
    component.executeConfirmAction();

    httpMock
      .expectOne(req => req.method === 'DELETE' && req.url.endsWith(`/tasks/${initialTasks[1].id}`))
      .flush({});
    fixture.detectChanges();

    expect(component.tasks().length).toBe(1);
    expect(component.completionPercentage()).toBe(50);
    expect(getProgressBar().getAttribute('aria-valuenow')).toBe('50');
  });

  it('should not flash filtered tasks while clearing a server filter before loadTasks resolves', () => {
    const initialTasks = [
      makeTask({ id: 't1', title: 'Tagged done', status: 'DONE', tags: [mockTag] }),
      makeTask({ id: 't2', title: 'Untagged todo', status: 'TODO', tags: [] }),
      makeTask({ id: 't3', title: 'Untagged todo 2', status: 'TODO', tags: [] }),
    ];
    initWithTasks(initialTasks);

    component.setTagFilter(mockTag.id);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}&tagId=${mockTag.id}`)
      .flush([initialTasks[0]]);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}`)
      .flush(initialTasks);
    fixture.detectChanges();

    expect(component.completionPercentage()).toBe(33);

    // Clear filter: before HTTP resolves, completion must still come from the unfiltered snapshot (33%), not filtered tasks (100%)
    component.setTagFilter('');
    fixture.detectChanges();
    expect(component.completionPercentage()).toBe(33);

    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}`)
      .flush(initialTasks);
    fixture.detectChanges();
    expect(component.completionPercentage()).toBe(33);
  });

  it('should mark progress unavailable when unfiltered loadTasks request fails', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${API_URL}/projects`).flush([mockProject]);
    httpMock.expectOne(`${API_URL}/tags`).flush([mockTag]);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${mockProject.id}`)
      .flush({ error: 'Server error' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(component.hasCompletionProgress()).toBe(false);
    expect(component.unfilteredSnapshotError()).toBe(true);
    const pill = fixture.nativeElement.querySelector('.stat-progress') as HTMLElement;
    expect(pill.textContent?.trim()).toBe('Progress unavailable');
  });

  it('should not let an in-flight unfiltered GET overwrite a newer local status mutation', () => {
    const initialTasks = [
      makeTask({ id: 't1', title: 'Tagged todo', status: 'TODO', tags: [mockTag] }),
      makeTask({ id: 't2', title: 'Untagged todo', status: 'TODO', tags: [] }),
    ];
    initWithTasks(initialTasks);

    component.setTagFilter(mockTag.id);
    const filteredReq = httpMock.expectOne(`${API_URL}/tasks?projectId=${mockProject.id}&tagId=${mockTag.id}`);
    const unfilteredReq = httpMock.expectOne(`${API_URL}/tasks?projectId=${mockProject.id}`);

    // Filtered list resolves first; unfiltered GET is still in flight
    filteredReq.flush([initialTasks[0]]);
    fixture.detectChanges();

    // User moves t1 to DONE while the unfiltered GET is still in flight (1/2 = 50%)
    component.updateStatus(initialTasks[0], 'DONE');
    const updatedTask = { ...initialTasks[0], status: 'DONE' as const };
    httpMock
      .expectOne(req => req.method === 'PUT' && req.url.endsWith(`/tasks/${initialTasks[0].id}`))
      .flush(updatedTask);
    fixture.detectChanges();

    expect(component.completionPercentage()).toBe(50);

    // Pre-mutation unfiltered GET resolves late — must NOT overwrite 50% back to 0%
    unfilteredReq.flush(initialTasks);
    fixture.detectChanges();

    expect(component.completionPercentage()).toBe(50);
  });

  it('should not contaminate the active project snapshot when createTask resolves after switching projects', () => {
    initWithTasks(
      [
        makeTask({ id: 't1', title: 'Done 1', status: 'DONE' }),
      ],
      [mockProject, secondProject]
    );
    expect(component.completionPercentage()).toBe(100);

    // Start creating a task in proj-1
    component.newTaskTitle.set('Late task for proj-1');
    component.createTask();
    const createReq = httpMock.expectOne(req => req.method === 'POST' && req.url.endsWith('/tasks'));

    // Switch to proj-2 and load its snapshot (1/1 DONE = 100%)
    component.onProjectChange(secondProject.id);
    httpMock
      .expectOne(`${API_URL}/tasks?projectId=${secondProject.id}`)
      .flush([makeTask({ id: 't2', projectId: secondProject.id, title: 'Proj 2 done', status: 'DONE' })]);
    fixture.detectChanges();
    expect(component.completionPercentage()).toBe(100);

    // Late POST from proj-1 resolves — must NOT pollute proj-2 snapshot (would drop to 50%)
    createReq.flush(makeTask({ id: 't3', projectId: mockProject.id, title: 'Late task for proj-1', status: 'TODO' }));
    fixture.detectChanges();

    expect(component.tasks().some(t => t.id === 't3')).toBe(false);
    expect(component.completionPercentage()).toBe(100);
  });
});
