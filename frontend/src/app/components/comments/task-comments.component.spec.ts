import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { TaskCommentsComponent } from './task-comments.component';
import { TaskFlowService } from '../../services/taskflow.service';
import { Task, TaskComment } from '../../models/taskflow.model';

describe('TaskCommentsComponent', () => {
  let fixture: ComponentFixture<TaskCommentsComponent>;
  let component: TaskCommentsComponent;
  let service: TaskFlowService;

  const sampleTask: Task = {
    id: 'task-1',
    projectId: 'proj-1',
    title: 'Sample Task',
    description: 'Description',
    priority: 'MEDIUM',
    status: 'TODO',
    dueDate: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const comment1: TaskComment = {
    id: 'comment-1',
    taskId: 'task-1',
    author: 'Alice',
    body: 'First comment',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const comment2: TaskComment = {
    id: 'comment-2',
    taskId: 'task-1',
    author: 'Bob',
    body: 'Second comment',
    createdAt: '2026-01-02T00:00:00.000Z',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskCommentsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskCommentsComponent);
    component = fixture.componentInstance;
    service = TestBed.inject(TaskFlowService);

    fixture.componentRef.setInput('task', sampleTask);
    fixture.detectChanges();
  });

  it('should remove only the matching comment when its ID exists in the list', () => {
    spyOn(service, 'deleteTaskComment').and.returnValue(of(undefined));
    component.comments.set([comment1, comment2]);

    component.deleteComment(comment1.id);

    expect(service.deleteTaskComment).toHaveBeenCalledWith(sampleTask.id, comment1.id);
    expect(component.comments()).toEqual([comment2]);
  });

  it('should leave the comments list unchanged when deleting a non-existent or stale comment ID', () => {
    spyOn(service, 'deleteTaskComment').and.returnValue(of(undefined));
    component.comments.set([comment1, comment2]);

    component.deleteComment('stale-comment-id');

    expect(service.deleteTaskComment).toHaveBeenCalledWith(sampleTask.id, 'stale-comment-id');
    expect(component.comments()).toEqual([comment1, comment2]);
  });
});
