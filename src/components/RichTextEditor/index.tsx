'use client';

import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import {
  type Editor,
  EditorContent,
  useEditor,
  useEditorState,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { type ReactNode, useRef, useState } from 'react';
import { useUpload } from '@/hooks/use-upload';
import {
  UPLOAD_INPUT_ACCEPT,
  type UploadAccept,
  UploadError,
} from '@/lib/upload-client';
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  BulletListIcon,
  DividerIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  OrderedListIcon,
  QuoteIcon,
  RedoIcon,
  StrikeIcon,
  UnderlineIcon,
  UndoIcon,
  VideoIcon,
} from './icons';
import { Video } from './video';
import './index.css';

interface RichTextEditorProps {
  defaultValue?: string;
  onChange: (html: string) => void;
  /** 图片 / 视频上传到 /api/upload 时的 module，默认 'portal' */
  uploadModule?: string;
  onUploadError?: (message: string) => void;
  /** 正文区最小高度（px），默认 360 */
  minHeight?: number;
}

type MediaAccept = Extract<UploadAccept, 'image' | 'video'>;

function mediaKind(file: File): MediaAccept | null {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  return null;
}

function insertMedia(editor: Editor, kind: MediaAccept, src: string) {
  if (kind === 'image') {
    editor.chain().focus().setImage({ src }).run();
  } else {
    editor
      .chain()
      .focus()
      .insertContent({ type: 'video', attrs: { src } })
      .run();
  }
}

/**
 * 基于 Tiptap 的富文本编辑器组件。
 * 使用非受控模式（defaultValue 仅在挂载时设置），避免光标跳位。
 * 通过 key prop 切换编辑内容时重新挂载。
 */
export function RichTextEditor({
  defaultValue = '',
  onChange,
  uploadModule = 'portal',
  onUploadError = (msg) => window.alert(msg),
  minHeight = 360,
}: RichTextEditorProps) {
  const upload = useUpload();
  const [uploading, setUploading] = useState(0);
  const editorRef = useRef<Editor | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const uploadFiles = (files: File[], forced?: MediaAccept) => {
    for (const file of files) {
      const kind = forced ?? mediaKind(file);
      if (!kind) continue;
      setUploading((n) => n + 1);
      upload(file, { module: uploadModule, accept: kind })
        .then((src) => {
          if (editorRef.current) insertMedia(editorRef.current, kind, src);
        })
        .catch((err: unknown) =>
          onUploadError(
            err instanceof UploadError ? err.message : '上传失败，请重试',
          ),
        )
        .finally(() => setUploading((n) => n - 1));
    }
  };

  const takeMediaFiles = (list: FileList | null | undefined) => {
    const files = Array.from(list ?? []).filter((f) => mediaKind(f));
    if (files.length === 0) return false;
    uploadFiles(files);
    return true;
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: { openOnClick: false, autolink: true },
      }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Image,
      Video,
    ],
    content: defaultValue,
    onCreate: ({ editor: ed }) => {
      editorRef.current = ed;
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
    editorProps: {
      handlePaste: (_view, event) => takeMediaFiles(event.clipboardData?.files),
      handleDrop: (_view, event) => takeMediaFiles(event.dataTransfer?.files),
    },
    immediatelyRender: false,
  });

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
            bold: e.isActive('bold'),
            italic: e.isActive('italic'),
            underline: e.isActive('underline'),
            strike: e.isActive('strike'),
            link: e.isActive('link'),
            h2: e.isActive('heading', { level: 2 }),
            h3: e.isActive('heading', { level: 3 }),
            blockquote: e.isActive('blockquote'),
            alignCenter: e.isActive({ textAlign: 'center' }),
            alignRight: e.isActive({ textAlign: 'right' }),
            bulletList: e.isActive('bulletList'),
            orderedList: e.isActive('orderedList'),
          }
        : null,
  });

  const run = (fn: (chain: ReturnType<Editor['chain']>) => void) => {
    if (editor) fn(editor.chain().focus());
  };

  const setLink = () => {
    if (!editor) return;
    const prev = editor.getAttributes('link').href as string | undefined;
    const href = window.prompt(
      '链接地址（留空则移除链接）',
      prev ?? 'https://',
    );
    if (href === null) return;
    const chain = editor.chain().focus().extendMarkRange('link');
    if (href.trim() === '') {
      chain.unsetLink().run();
    } else {
      chain.setLink({ href: href.trim() }).run();
    }
  };

  const pickFiles =
    (kind: MediaAccept) => (e: React.ChangeEvent<HTMLInputElement>) => {
      uploadFiles(Array.from(e.target.files ?? []), kind);
      e.target.value = '';
    };

  return (
    <div className="rich-text-editor">
      <div className="rich-text-editor__toolbar">
        <ToolbarGroup>
          <ToolbarButton
            disabled={!state?.canUndo}
            onClick={() => run((c) => c.undo().run())}
            title="撤销 (Ctrl+Z)"
          >
            <UndoIcon />
          </ToolbarButton>
          <ToolbarButton
            disabled={!state?.canRedo}
            onClick={() => run((c) => c.redo().run())}
            title="重做 (Ctrl+Shift+Z)"
          >
            <RedoIcon />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarGroup>
          <ToolbarButton
            active={state?.h2}
            onClick={() => run((c) => c.toggleHeading({ level: 2 }).run())}
            title="二级标题"
          >
            <span className="rich-text-editor__text-icon">H2</span>
          </ToolbarButton>
          <ToolbarButton
            active={state?.h3}
            onClick={() => run((c) => c.toggleHeading({ level: 3 }).run())}
            title="三级标题"
          >
            <span className="rich-text-editor__text-icon">H3</span>
          </ToolbarButton>
          <ToolbarButton
            active={state?.blockquote}
            onClick={() => run((c) => c.toggleBlockquote().run())}
            title="引用"
          >
            <QuoteIcon />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarGroup>
          <ToolbarButton
            active={state?.bold}
            onClick={() => run((c) => c.toggleBold().run())}
            title="加粗 (Ctrl+B)"
          >
            <BoldIcon />
          </ToolbarButton>
          <ToolbarButton
            active={state?.italic}
            onClick={() => run((c) => c.toggleItalic().run())}
            title="斜体 (Ctrl+I)"
          >
            <ItalicIcon />
          </ToolbarButton>
          <ToolbarButton
            active={state?.underline}
            onClick={() => run((c) => c.toggleUnderline().run())}
            title="下划线 (Ctrl+U)"
          >
            <UnderlineIcon />
          </ToolbarButton>
          <ToolbarButton
            active={state?.strike}
            onClick={() => run((c) => c.toggleStrike().run())}
            title="删除线"
          >
            <StrikeIcon />
          </ToolbarButton>
          <ToolbarButton active={state?.link} onClick={setLink} title="链接">
            <LinkIcon />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarGroup>
          <ToolbarButton
            active={!!state && !state.alignCenter && !state.alignRight}
            onClick={() => run((c) => c.setTextAlign('left').run())}
            title="左对齐"
          >
            <AlignLeftIcon />
          </ToolbarButton>
          <ToolbarButton
            active={state?.alignCenter}
            onClick={() => run((c) => c.setTextAlign('center').run())}
            title="居中"
          >
            <AlignCenterIcon />
          </ToolbarButton>
          <ToolbarButton
            active={state?.alignRight}
            onClick={() => run((c) => c.setTextAlign('right').run())}
            title="右对齐"
          >
            <AlignRightIcon />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarGroup>
          <ToolbarButton
            active={state?.bulletList}
            onClick={() => run((c) => c.toggleBulletList().run())}
            title="无序列表"
          >
            <BulletListIcon />
          </ToolbarButton>
          <ToolbarButton
            active={state?.orderedList}
            onClick={() => run((c) => c.toggleOrderedList().run())}
            title="有序列表"
          >
            <OrderedListIcon />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarGroup>
          <ToolbarButton
            onClick={() => imageInputRef.current?.click()}
            title="插入图片（也可直接粘贴或拖入）"
          >
            <ImageIcon />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => videoInputRef.current?.click()}
            title="插入视频（mp4 / webm）"
          >
            <VideoIcon />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => run((c) => c.setHorizontalRule().run())}
            title="分割线"
          >
            <DividerIcon />
          </ToolbarButton>
        </ToolbarGroup>

        {uploading > 0 && (
          <span className="rich-text-editor__status">
            <span className="rich-text-editor__spinner" />
            上传中…
          </span>
        )}
        <input
          accept={UPLOAD_INPUT_ACCEPT.image}
          multiple
          onChange={pickFiles('image')}
          ref={imageInputRef}
          style={{ display: 'none' }}
          type="file"
        />
        <input
          accept={UPLOAD_INPUT_ACCEPT.video}
          onChange={pickFiles('video')}
          ref={videoInputRef}
          style={{ display: 'none' }}
          type="file"
        />
      </div>

      <div className="rich-text-editor__content" style={{ minHeight }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function ToolbarGroup({ children }: { children: ReactNode }) {
  return <div className="rich-text-editor__group">{children}</div>;
}

function ToolbarButton({
  title,
  active,
  disabled,
  onClick,
  children,
}: {
  title: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      aria-label={title}
      aria-pressed={active}
      className={`rich-text-editor__btn${
        active ? ' rich-text-editor__btn--active' : ''
      }`}
      disabled={disabled}
      onClick={onClick}
      onMouseDown={(e) => e.preventDefault()}
      title={title}
      type="button"
    >
      {children}
    </button>
  );
}
