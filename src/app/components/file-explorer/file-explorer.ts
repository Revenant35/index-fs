import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FileSystemService } from '../../services/file-system.service';
import { FileSystemEntry } from '../../models/filesystem.models';
import { ConfirmDialog } from '../dialogs/confirm-dialog/confirm-dialog';
import { CreateDialog, CreateDialogResult } from '../dialogs/create-dialog/create-dialog';
import { RenameDialog } from '../dialogs/rename-dialog/rename-dialog';
import { FileEditor } from '../file-editor/file-editor';

@Component({
  selector: 'app-file-explorer',
  imports: [DatePipe, FormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatListModule, MatMenuModule, MatProgressBarModule, FileEditor],
  templateUrl: './file-explorer.html',
  styleUrl: './file-explorer.scss',
})
export class FileExplorer implements OnInit, OnDestroy {
  private fs = inject(FileSystemService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private popstateHandler = () => this.onPopState();

  currentPath = signal(this.readPathFromUrl());
  entries = signal<FileSystemEntry[]>([]);
  loading = signal(false);
  searchQuery = signal('');
  searchResults = signal<FileSystemEntry[]>([]);
  searching = signal(false);
  clipboard = signal<FileSystemEntry | null>(null);
  clipboardOp = signal<'cut' | 'copy' | null>(null);
  currentFile = signal<FileSystemEntry | null>(null);
  emptyFolders = signal<Set<string>>(new Set());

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

  async onSearch(query: string): Promise<void> {
    this.searchQuery.set(query);
    if (!query.trim()) {
      this.searchResults.set([]);
      this.searching.set(false);
      return;
    }
    this.searching.set(true);
    const results = await this.fs.search(query.trim());
    results.sort((a, b) => a.name.localeCompare(b.name));
    this.searchResults.set(results);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.searchResults.set([]);
    this.searching.set(false);
  }

  onSearchResultClick(entry: FileSystemEntry): void {
    if (entry.type === 'folder') {
      this.navigateTo(entry.path);
    } else {
      const parent = this.fs.getParentPath(entry.path);
      this.currentPath.set(parent);
      this.openFile(entry);
    }
    this.clearSearch();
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
        await this.fs.createFile(this.currentPath(), result.name, result.content ?? '');
      }
      this.snackBar.open(`Created ${type} "${result.name}"`, undefined, { duration: 3000 });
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
        const currentParent = this.fs.getParentPath(entry.type === 'folder' ? entry.path : entry.path);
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

  private static readonly DEVICON_MAP: Record<string, string> = {
    ts: 'devicon-typescript-plain colored',
    tsx: 'devicon-typescript-plain colored',
    js: 'devicon-javascript-plain colored',
    jsx: 'devicon-javascript-plain colored',
    py: 'devicon-python-plain colored',
    html: 'devicon-html5-plain colored',
    css: 'devicon-css3-plain colored',
    scss: 'devicon-sass-original colored',
    sass: 'devicon-sass-original colored',
    less: 'devicon-less-plain-wordmark colored',
    json: 'devicon-json-plain colored',
    md: 'devicon-markdown-original',
    yml: 'devicon-yaml-plain colored',
    yaml: 'devicon-yaml-plain colored',
    rs: 'devicon-rust-original',
    go: 'devicon-go-original-wordmark colored',
    java: 'devicon-java-plain colored',
    rb: 'devicon-ruby-plain colored',
    php: 'devicon-php-plain colored',
    swift: 'devicon-swift-plain colored',
    kt: 'devicon-kotlin-plain colored',
    c: 'devicon-c-plain colored',
    cpp: 'devicon-cplusplus-plain colored',
    cs: 'devicon-csharp-plain colored',
    sh: 'devicon-bash-plain',
    bash: 'devicon-bash-plain',
    sql: 'devicon-azuresqldatabase-plain colored',
    xml: 'devicon-xml-plain colored',
    svg: 'devicon-svg-plain colored',
    docker: 'devicon-docker-plain colored',
    dockerfile: 'devicon-docker-plain colored',
    git: 'devicon-git-plain colored',
    npm: 'devicon-npm-original-wordmark colored',
  };

  fileIcon(entry: FileSystemEntry): string | null {
    if (entry.type === 'folder') return null;
    const ext = entry.name.split('.').pop()?.toLowerCase() ?? '';
    const nameLC = entry.name.toLowerCase();
    if (nameLC === 'dockerfile') return FileExplorer.DEVICON_MAP['docker'];
    if (nameLC === '.gitignore') return FileExplorer.DEVICON_MAP['git'];
    if (nameLC === 'package.json') return FileExplorer.DEVICON_MAP['npm'];
    return FileExplorer.DEVICON_MAP[ext] ?? null;
  }

  folderIcon(entry: FileSystemEntry): string {
    return this.emptyFolders().has(entry.path) ? 'folder_open' : 'folder';
  }

  formatSize(entry: FileSystemEntry): string {
    if (entry.type === 'folder') return '';
    if (entry.size < 1024) return entry.size + ' B';
    return (entry.size / 1024).toFixed(1) + ' KB';
  }
}
