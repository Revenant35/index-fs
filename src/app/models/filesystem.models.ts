export interface FileSystemEntry {
  id?: number;
  path: string;
  name: string;
  type: 'file' | 'folder';
  content?: string;
  size: number;
  createdAt: Date;
  modifiedAt: Date;
}
