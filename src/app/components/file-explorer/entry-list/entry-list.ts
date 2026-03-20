import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { FileSystemEntry } from '../../../models/filesystem.models';

@Component({
  selector: 'app-entry-list',
  imports: [DatePipe, MatIconModule, MatListModule, MatMenuModule, MatButtonModule],
  templateUrl: './entry-list.html',
  styleUrl: './entry-list.scss',
})
export class EntryList {
  entries = input.required<FileSystemEntry[]>();
  searchMode = input(false);
  emptyFolders = input<Set<string>>(new Set());

  entryClick = output<FileSystemEntry>();
  entryCut = output<{ event: Event; entry: FileSystemEntry }>();
  entryCopy = output<{ event: Event; entry: FileSystemEntry }>();
  entryRename = output<{ event: Event; entry: FileSystemEntry }>();
  entryDelete = output<{ event: Event; entry: FileSystemEntry }>();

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
    if (nameLC === 'dockerfile') return EntryList.DEVICON_MAP['docker'];
    if (nameLC === '.gitignore') return EntryList.DEVICON_MAP['git'];
    if (nameLC === 'package.json') return EntryList.DEVICON_MAP['npm'];
    return EntryList.DEVICON_MAP[ext] ?? null;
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
