import { Component, computed, output, input, signal, afterNextRender } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { marked } from 'marked';
import { CodeEditor } from '../code-editor/code-editor';
import { FileSystemEntry } from '../../models/filesystem.models';

@Component({
  selector: 'app-file-editor',
  imports: [
    MatButtonModule, MatButtonToggleModule,
    MatIconModule, MatTooltipModule, CodeEditor,
  ],
  templateUrl: './file-editor.html',
  styleUrl: './file-editor.scss',
})
export class FileEditor {
  entry = input.required<FileSystemEntry>();

  closed = output<void>();
  saved = output<string>();

  content = signal('');
  mode = signal<'edit' | 'preview'>('edit');
  private initialized = false;

  lineCount = computed(() => {
    const text = this.content();
    if (!text) return 1;
    return text.split('\n').length;
  });

  fileSize = computed(() => {
    const bytes = new Blob([this.content()]).size;
    if (bytes < 1024) return bytes + ' B';
    return (bytes / 1024).toFixed(1) + ' KB';
  });

  isMarkdown = computed(() => {
    const ext = this.entry().name.split('.').pop()?.toLowerCase();
    return ext === 'md' || ext === 'markdown';
  });

  hasPreview = computed(() => this.isMarkdown());

  previewHtml = computed(() => {
    return marked.parse(this.content(), { async: false }) as string;
  });

  constructor() {
    afterNextRender(() => {
      if (!this.initialized) {
        this.content.set(this.entry().content ?? '');
        this.initialized = true;
      }
    });
  }

  setMode(mode: 'edit' | 'preview'): void {
    this.mode.set(mode);
  }

  save(): void {
    this.saved.emit(this.content());
  }

  close(): void {
    this.closed.emit();
  }

  download(): void {
    const blob = new Blob([this.content()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = this.entry().name;
    a.click();
    URL.revokeObjectURL(url);
  }
}
