'use client';

import { createContext, useCallback, useContext, useState } from 'react';
import { uploadToServer } from '@/lib/upload-client';

const UploadScopeContext = createContext<(delta: 1 | -1) => void>(() => {});

/** 包住编辑区，其中的上传组件会把进行中的数量报给 useUploadScope */
export const UploadScope = UploadScopeContext.Provider;

/** 编辑区内是否有文件正在上传；report 传给 <UploadScope value> */
export function useUploadScope() {
  const [count, setCount] = useState(0);
  const report = useCallback((delta: 1 | -1) => setCount((n) => n + delta), []);
  return { uploading: count > 0, report };
}

/** 上传文件，并计入所在的 UploadScope */
export function useUpload(): typeof uploadToServer {
  const report = useContext(UploadScopeContext);
  return useCallback(
    async (file, options) => {
      report(1);
      try {
        return await uploadToServer(file, options);
      } finally {
        report(-1);
      }
    },
    [report],
  );
}
