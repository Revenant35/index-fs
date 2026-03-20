import { Component, computed, ElementRef, EventEmitter, input, Output, signal, viewChild, afterNextRender } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { marked } from 'marked';
import Prism from 'prismjs';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-scss';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-markdown';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-ruby';
import 'prismjs/components/prism-swift';
import 'prismjs/components/prism-kotlin';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-csharp';
import { FileSystemEntry } from '../../models/filesystem.models';

const EXT_TO_LANG: Record<string, string> = {
  ts: 'typescript',
  tsx: 'typescript',
  js: 'javascript',
  jsx: 'javascript',
  css: 'css',
  scss: 'scss',
  sass: 'scss',
  html: 'markup',
  xml: 'markup',
  svg: 'markup',
  json: 'json',
  md: 'markdown',
  py: 'python',
  java: 'java',
  sh: 'bash',
  bash: 'bash',
  yml: 'yaml',
  yaml: 'yaml',
  sql: 'sql',
  go: 'go',
  rs: 'rust',
  rb: 'ruby',
  swift: 'swift',
  kt: 'kotlin',
  c: 'c',
  cpp: 'cpp',
  cs: 'csharp',
};

@Component({
  selector: 'app-file-editor',
  imports: [
    FormsModule, MatButtonModule, MatButtonToggleModule,
    MatFormFieldModule, MatIconModule, MatInputModule,
  ],
  templateUrl: './file-editor.html',
  styleUrl: './file-editor.scss',
})
export class FileEditor {
  entry = input.required<FileSystemEntry>();

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<string>();

  codeEl = viewChild<ElementRef>('codeBlock');

  content = signal('');
  mode = signal<'edit' | 'preview'>('edit');
  private initialized = false;

  language = computed(() => {
    const ext = this.entry().name.split('.').pop()?.toLowerCase() ?? '';
    return EXT_TO_LANG[ext] ?? null;
  });

  isMarkdown = computed(() => {
    const ext = this.entry().name.split('.').pop()?.toLowerCase();
    return ext === 'md' || ext === 'markdown';
  });

  hasPreview = computed(() => this.isMarkdown() || !!this.language());

  previewHtml = computed(() => {
    const text = this.content();
    if (this.isMarkdown()) {
      return marked.parse(text, { async: false }) as string;
    }
    const lang = this.language();
    if (!lang || !Prism.languages[lang]) return this.escapeHtml(text);
    return Prism.highlight(text, Prism.languages[lang], lang);
  });

  constructor() {
    afterNextRender(() => {
      if (!this.initialized) {
        this.content.set(this.entry().content ?? '');
        this.initialized = true;
      }
      this.updateHighlight();
    });
  }

  setMode(mode: 'edit' | 'preview'): void {
    this.mode.set(mode);
    if (mode === 'preview') {
      setTimeout(() => this.updateHighlight());
    }
  }

  save(): void {
    this.saved.emit(this.content());
  }

  close(): void {
    this.closed.emit();
  }

  private updateHighlight(): void {
    const el = this.codeEl()?.nativeElement;
    if (el) {
      el.innerHTML = this.previewHtml();
    }
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
