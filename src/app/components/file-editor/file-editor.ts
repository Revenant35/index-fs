import { Component, computed, ElementRef, output, input, signal, viewChild, afterNextRender } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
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
    MatFormFieldModule, MatIconModule, MatInputModule, MatTooltipModule,
  ],
  templateUrl: './file-editor.html',
  styleUrl: './file-editor.scss',
})
export class FileEditor {
  entry = input.required<FileSystemEntry>();

  closed = output<void>();
  saved = output<string>();

  codeEl = viewChild<ElementRef>('codeBlock');
  textareaEl = viewChild<ElementRef>('textareaEl');
  lineNumbersEl = viewChild<ElementRef>('lineNumbers');

  content = signal('');
  mode = signal<'edit' | 'preview'>('edit');
  private initialized = false;

  lineCount = computed(() => {
    const text = this.content();
    if (!text) return 1;
    return text.split('\n').length;
  });

  lineNumberList = computed(() => {
    const count = this.lineCount();
    return Array.from({ length: count }, (_, i) => i + 1);
  });

  fileSize = computed(() => {
    const bytes = new Blob([this.content()]).size;
    if (bytes < 1024) return bytes + ' B';
    return (bytes / 1024).toFixed(1) + ' KB';
  });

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

  syncScroll(): void {
    const textarea = this.textareaEl()?.nativeElement;
    const gutter = this.lineNumbersEl()?.nativeElement;
    if (textarea && gutter) {
      gutter.scrollTop = textarea.scrollTop;
    }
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
