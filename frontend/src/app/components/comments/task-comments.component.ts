import { Component, OnDestroy, input, output, signal, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Task, TaskComment } from '../../models/taskflow.model';
import { TaskFlowService } from '../../services/taskflow.service';

@Component({
  selector: 'app-task-comments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './task-comments.component.html',
  styleUrls: ['./task-comments.component.css']
})
export class TaskCommentsComponent implements OnDestroy {
  private service = inject(TaskFlowService);
  private loadSub: Subscription | null = null;
  private submitSub: Subscription | null = null;
  private deleteSub: Subscription | null = null;
  private activeSearchQuery = '';

  isOpen = input<boolean>(false);
  task = input<Task | null>(null);
  authorName = input<string>('Anonymous');
  canMutate = input<boolean>(true);

  close = output<void>();

  comments = signal<TaskComment[]>([]);
  loading = signal<boolean>(false);
  submitting = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  searchQuery = signal<string>('');
  newCommentBody = signal<string>('');

  constructor() {
    effect(() => {
      const open = this.isOpen();
      const currentTask = this.task();
      if (open && currentTask) {
        this.activeSearchQuery = '';
        this.searchQuery.set('');
        this.newCommentBody.set('');
        this.errorMessage.set(null);
        this.comments.set([]);
        this.loadComments(currentTask.id);
      } else if (!open) {
        this.loadSub?.unsubscribe();
        this.loadSub = null;
      }
    });
  }

  ngOnDestroy(): void {
    this.loadSub?.unsubscribe();
    this.submitSub?.unsubscribe();
    this.deleteSub?.unsubscribe();
  }

  trackByCommentId(_index: number, comment: TaskComment): string {
    return comment.id;
  }

  loadComments(taskId: string, search?: string): void {
    this.loadSub?.unsubscribe();
    this.activeSearchQuery = (search ?? '').trim();
    this.loading.set(true);
    this.errorMessage.set(null);

    this.loadSub = this.service.getTaskComments(taskId, this.activeSearchQuery || undefined).subscribe({
      next: (list) => {
        this.comments.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err?.error?.error || 'Failed to load comments.');
        this.loading.set(false);
      }
    });
  }

  onSearch(): void {
    const currentTask = this.task();
    if (!currentTask) return;
    this.loadComments(currentTask.id, this.searchQuery());
  }

  addComment(): void {
    const currentTask = this.task();
    const body = this.newCommentBody().trim();
    if (!currentTask || !body || this.submitting()) return;

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.submitSub?.unsubscribe();
    this.submitSub = this.service
      .addTaskComment(currentTask.id, { body })
      .subscribe({
        next: (created) => {
          const query = this.activeSearchQuery.toLowerCase();
          if (!query || created.body.toLowerCase().includes(query)) {
            this.comments.update((list) => [created, ...list]);
          }
          this.newCommentBody.set('');
          this.submitting.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.error || 'Failed to add comment.');
          this.submitting.set(false);
        }
      });
  }

  deleteComment(commentId: string): void {
    const currentTask = this.task();
    if (!currentTask) return;

    this.deleteSub?.unsubscribe();
    this.deleteSub = this.service.deleteTaskComment(currentTask.id, commentId).subscribe({
      next: () => {
        this.removeCommentFromList(commentId);
      },
      error: (err) => {
        this.errorMessage.set(err?.error?.error || 'Failed to delete comment.');
      }
    });
  }

  private removeCommentFromList(commentId: string): void {
    const updated = [...this.comments()];
    const idx = updated.findIndex((c) => c.id === commentId);
    if (idx === -1) return;
    updated.splice(idx, 1);
    this.comments.set(updated);
  }

  onClose(): void {
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('comments-modal-backdrop')) {
      this.onClose();
    }
  }
}
