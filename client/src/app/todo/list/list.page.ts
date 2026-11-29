import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { MessagesService } from '../../service/messages.service';
import { TodoService } from '../todo.service';
import { Todo } from '../../api/types';
import {
  IonButtons,
  IonButton,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonMenuButton,
  IonRefresher,
  IonRefresherContent,
  IonRouterLink,
  IonSpinner,
  IonText,
  RefresherCustomEvent,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-list',
  templateUrl: './list.page.html',
  imports: [
    RouterLink,
    IonRouterLink,
    IonContent,
    IonList,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonItem,
    IonButton,
    IonButtons,
    IonMenuButton,
    IonRefresher,
    IonRefresherContent,
    IonLabel,
    IonFab,
    IonFabButton,
    IonIcon,
    IonSpinner,
    IonText,
  ],
})
export class ListPage implements OnInit {
  readonly loading = signal(true);
  readonly loadFailed = signal(false);
  private readonly todoService = inject(TodoService);

  private readonly title = inject(Title);
  private readonly messages = inject(MessagesService);
  private readonly active = signal(false);
  private previousTitle = '';
  readonly todos = toSignal(this.todoService.getTodos(), {initialValue: [] as Todo[]});
  readonly unfinished = computed(() => this.todos().filter(todo => !todo.completed).length);
  readonly pending = signal<ReadonlySet<number>>(new Set());

  constructor() {
    effect(() => {
      if (this.active() && !this.loading() && !this.loadFailed()) this.title.setTitle(`Todos (${this.unfinished()} unfinished)`);
    });
    addIcons({ add });
  }

  ngOnInit(): void {
    this.loadTodos();
  }

  ionViewWillEnter(): void {
    this.previousTitle = this.title.getTitle();
    this.active.set(true);
  }

  ionViewWillLeave(): void {
    this.active.set(false);
    this.title.setTitle(this.previousTitle);
  }

  async setCompleted(id: number, completed: boolean): Promise<void> {
    if (this.pending().has(id)) return;
    this.pending.update(ids => new Set([...ids, id]));
    try {
      await firstValueFrom(this.todoService.setCompleted(id, completed));
    } catch {
      await this.messages.showErrorToast('Could not update task completion');
      return;
    } finally {
      this.pending.update(ids => { const next = new Set(ids); next.delete(id); return next; });
    }
    if (completed) {
      await this.messages.showSuccessToast('Task completed', 6000, () => { void this.setCompleted(id, false); });
    }
  }

  refresh(event: RefresherCustomEvent): void {
    this.loadFailed.set(false);
    this.todoService.loadTodos().subscribe({
      complete: () => event.target.complete(),
      error: () => {
        this.loadFailed.set(true);
        event.target.complete();
      },
    });
  }

  retry(): void {
    this.loading.set(true);
    this.loadTodos();
  }

  private loadTodos(): void {
    this.loadFailed.set(false);
    this.todoService.loadTodos().subscribe({
      error: () => {
        this.loading.set(false);
        this.loadFailed.set(true);
      },
      complete: () => this.loading.set(false),
    });
  }
}
