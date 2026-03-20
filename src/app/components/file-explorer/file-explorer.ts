import { Component, computed, inject, OnDestroy, OnInit, resource, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FileSystemService } from '../../services/file-system.service';
import { FileSystemEntry } from '../../models/filesystem.models';
import { ConfirmDialog } from '../dialogs/confirm-dialog/confirm-dialog';
import { CreateDialog, CreateDialogResult } from '../dialogs/create-dialog/create-dialog';
import { RenameDialog } from '../dialogs/rename-dialog/rename-dialog';
import { FileEditor } from '../file-editor/file-editor';
import { BreadcrumbNav } from './breadcrumb-nav/breadcrumb-nav';
import { SearchBar } from './search-bar/search-bar';
import { EntryList } from './entry-list/entry-list';
import { debounce, form, FormField } from '@angular/forms/signals';

@Component({
  selector: 'app-file-explorer',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
    FileEditor,
    BreadcrumbNav,
    SearchBar,
    EntryList,
    FormField,
  ],
  templateUrl: './file-explorer.html',
  styleUrl: './file-explorer.scss',
})
export class FileExplorer implements OnInit, OnDestroy {
  private fs = inject(FileSystemService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private popstateHandler = () => this.onPopState();

  private readonly query = signal({
    search: '',
  });

  protected readonly searchForm = form(this.query, (p) => {
    debounce(p.search, 300);
  });

  currentPath = signal(this.readPathFromUrl());
  entries = signal<FileSystemEntry[]>([]);
  loading = signal(false);
  clipboard = signal<FileSystemEntry | null>(null);
  clipboardOp = signal<'cut' | 'copy' | null>(null);
  currentFile = signal<FileSystemEntry | null>(null);
  emptyFolders = signal<Set<string>>(new Set());

  searchResults = resource({
    params: () => ({ query: this.query() }),
    loader: async ({ params }) => {
      const query = params.query.search.trim();
      if (!query) {
        return [];
      }

      const results = await this.fs.search(query);
      results.sort((a, b) => a.name.localeCompare(b.name));
      return results;
    },
    defaultValue: [],
  });

  searching = computed(() => this.query().search.trim().length > 0);

  breadcrumbs = computed(() => {
    const path = this.currentPath();
    if (path === '/') return [{ name: 'Root', path: '/' }];

    const parts = path.split('/').filter(Boolean);
    const crumbs = [{ name: 'Root', path: '/' }];
    let accumulated = '/';
    for (const part of parts) {
      accumulated += part + '/';
      crumbs.push({ name: part, path: accumulated });
    }
    return crumbs;
  });

  async ngOnInit(): Promise<void> {
    window.addEventListener('popstate', this.popstateHandler);
    await this.loadEntries();
  }

  ngOnDestroy(): void {
    window.removeEventListener('popstate', this.popstateHandler);
  }

  private onPopState(): void {
    const path = this.readPathFromUrl();
    if (path.endsWith('/')) {
      this.currentFile.set(null);
      if (path !== this.currentPath()) {
        this.currentPath.set(path);
      }
      this.loadEntries();
    } else {
      this.currentPath.set(path);
    }
  }

  async loadEntries(): Promise<void> {
    this.loading.set(true);
    try {
      const result = await this.fs.listDirectoryWithMeta(this.currentPath());
      result.entries.sort((a, b) => {
        if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      this.entries.set(result.entries);
      this.emptyFolders.set(result.emptyFolders);
    } finally {
      this.loading.set(false);
    }
  }

  navigateTo(path: string): void {
    this.currentFile.set(null);
    this.currentPath.set(path);
    history.pushState(null, '', path);
    this.loadEntries();
  }

  private readPathFromUrl(): string {
    const decoded = decodeURIComponent(window.location.pathname);
    if (decoded === '' || decoded === '/') return '/';
    return decoded.endsWith('/') ? decoded : decoded + '/';
  }

  onSearchResultClick(entry: FileSystemEntry): void {
    if (entry.type === 'folder') {
      this.navigateTo(entry.path);
    } else {
      const parent = this.fs.getParentPath(entry.path);
      this.currentPath.set(parent);
      this.openFile(entry);
    }
    this.query.set({
      search: ''
    });
  }

  onEntryClick(entry: FileSystemEntry): void {
    if (entry.type === 'folder') {
      this.navigateTo(entry.path);
    } else {
      this.openFile(entry);
    }
  }

  private openFile(entry: FileSystemEntry): void {
    this.currentFile.set(entry);
    const filePath = entry.path.endsWith('/') ? entry.path : entry.path.replace(/\/$/, '');
    history.pushState(null, '', filePath);
  }

  async onFileSaved(content: string): Promise<void> {
    const entry = this.currentFile();
    if (!entry) return;
    await this.fs.updateFileContent(entry, content);
    this.snackBar.open(`Saved "${entry.name}"`, undefined, { duration: 3000 });
    this.currentFile.set(null);
    history.pushState(null, '', this.currentPath());
    await this.loadEntries();
  }

  onFileClosed(): void {
    this.currentFile.set(null);
    history.back();
  }

  openCreateDialog(type: 'file' | 'folder'): void {
    const ref = this.dialog.open(CreateDialog, {
      width: '400px',
      data: { type },
    });

    ref.afterClosed().subscribe(async (result: CreateDialogResult | undefined) => {
      if (!result) return;
      if (type === 'folder') {
        await this.fs.createFolder(this.currentPath(), result.name);
      } else {
        const entry = await this.fs.createFile(this.currentPath(), result.name);
        this.snackBar.open(`Created file "${result.name}"`, undefined, { duration: 3000 });
        await this.loadEntries();
        this.openFile(entry);
        return;
      }
      this.snackBar.open(`Created folder "${result.name}"`, undefined, { duration: 3000 });
      await this.loadEntries();
    });
  }

  openRenameDialog(event: Event, entry: FileSystemEntry): void {
    event.stopPropagation();
    const ref = this.dialog.open(RenameDialog, {
      width: '400px',
      data: { currentName: entry.name },
    });

    ref.afterClosed().subscribe(async (newName: string | undefined) => {
      if (!newName || newName === entry.name) return;
      const oldName = entry.name;
      await this.fs.renameEntry(entry, newName);
      this.snackBar.open(`Renamed "${oldName}" to "${newName}"`, undefined, { duration: 3000 });
      await this.loadEntries();
    });
  }

  deleteEntry(event: Event, entry: FileSystemEntry): void {
    event.stopPropagation();
    const isFolder = entry.type === 'folder';
    const ref = this.dialog.open(ConfirmDialog, {
      width: '400px',
      data: {
        title: `Delete ${isFolder ? 'folder' : 'file'}`,
        message: isFolder
          ? `Delete "${entry.name}" and all its contents?`
          : `Delete "${entry.name}"?`,
      },
    });

    ref.afterClosed().subscribe(async (confirmed: boolean) => {
      if (!confirmed) return;
      await this.fs.deleteEntry(entry);
      this.snackBar.open(`Deleted "${entry.name}"`, undefined, { duration: 3000 });
      await this.loadEntries();
    });
  }

  cutEntry(event: Event, entry: FileSystemEntry): void {
    event.stopPropagation();
    this.clipboard.set(entry);
    this.clipboardOp.set('cut');
    this.snackBar.open(`Cut "${entry.name}"`, undefined, { duration: 3000 });
  }

  copyEntry(event: Event, entry: FileSystemEntry): void {
    event.stopPropagation();
    this.clipboard.set(entry);
    this.clipboardOp.set('copy');
    this.snackBar.open(`Copied "${entry.name}"`, undefined, { duration: 3000 });
  }

  async pasteEntry(): Promise<void> {
    const entry = this.clipboard();
    const op = this.clipboardOp();
    if (!entry || !op) return;

    try {
      if (op === 'cut') {
        const currentParent = this.fs.getParentPath(
          entry.type === 'folder' ? entry.path : entry.path,
        );
        if (currentParent === this.currentPath()) {
          this.snackBar.open('Already in the same folder', undefined, { duration: 3000 });
          return;
        }
        await this.fs.moveEntry(entry, this.currentPath());
        this.clipboard.set(null);
        this.clipboardOp.set(null);
        this.snackBar.open(`Moved "${entry.name}"`, undefined, { duration: 3000 });
      } else {
        await this.fs.copyEntry(entry, this.currentPath());
        this.snackBar.open(`Pasted copy of "${entry.name}"`, undefined, { duration: 3000 });
      }
      await this.loadEntries();
    } catch (e: any) {
      this.snackBar.open(e.message, undefined, { duration: 3000 });
    }
  }
}
