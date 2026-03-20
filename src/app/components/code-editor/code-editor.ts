import { Component, ElementRef, input, model, viewChild, afterNextRender, OnDestroy, effect } from '@angular/core';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState, Extension } from '@codemirror/state';
import { javascript } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { python } from '@codemirror/lang-python';
import { java } from '@codemirror/lang-java';
import { sql } from '@codemirror/lang-sql';
import { rust } from '@codemirror/lang-rust';
import { cpp } from '@codemirror/lang-cpp';
import { go } from '@codemirror/lang-go';
import { oneDark } from '@codemirror/theme-one-dark';

const EXT_TO_LANG: Record<string, () => Extension> = {
  ts: () => javascript({ typescript: true }),
  tsx: () => javascript({ typescript: true, jsx: true }),
  js: () => javascript(),
  jsx: () => javascript({ jsx: true }),
  css: () => css(),
  scss: () => css(),
  sass: () => css(),
  html: () => html(),
  xml: () => html(),
  svg: () => html(),
  json: () => json(),
  md: () => markdown(),
  markdown: () => markdown(),
  py: () => python(),
  java: () => java(),
  sql: () => sql(),
  go: () => go(),
  rs: () => rust(),
  c: () => cpp(),
  cpp: () => cpp(),
  cs: () => cpp(),
  kt: () => java(),
  rb: () => python(),
  sh: () => markdown(),
  bash: () => markdown(),
  yml: () => markdown(),
  yaml: () => markdown(),
  swift: () => javascript(),
};

@Component({
  selector: 'app-code-editor',
  templateUrl: './code-editor.html',
  styleUrl: './code-editor.scss',
})
export class CodeEditor implements OnDestroy {
  filename = input.required<string>();
  content = model.required<string>();

  private hostEl = viewChild.required<ElementRef>('editorHost');
  private editorView: EditorView | null = null;
  private suppressSync = false;

  constructor() {
    afterNextRender(() => this.createEditor());

    effect(() => {
      const value = this.content();
      const view = this.editorView;
      if (!view || this.suppressSync) return;
      const current = view.state.doc.toString();
      if (value !== current) {
        view.dispatch({
          changes: { from: 0, to: current.length, insert: value },
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.editorView?.destroy();
  }

  private createEditor(): void {
    const host = this.hostEl().nativeElement;
    this.editorView?.destroy();

    const ext = this.filename().split('.').pop()?.toLowerCase() ?? '';
    const langFactory = EXT_TO_LANG[ext];

    const extensions: Extension[] = [
      basicSetup,
      oneDark,
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          this.suppressSync = true;
          this.content.set(update.state.doc.toString());
          this.suppressSync = false;
        }
      }),
      EditorView.theme({
        '&': { height: '100%' },
        '.cm-scroller': { overflow: 'auto' },
      }),
    ];

    if (langFactory) {
      extensions.push(langFactory());
    }

    this.editorView = new EditorView({
      state: EditorState.create({
        doc: this.content(),
        extensions,
      }),
      parent: host,
    });
  }
}
