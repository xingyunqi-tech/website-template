'use client';

import { App } from 'antd';
import { useCallback } from 'react';

/** 关闭编辑器前确认：有未保存的修改或上传时先询问，否则直接关闭 */
export function useDiscardConfirm() {
  const { modal } = App.useApp();
  return useCallback(
    (hasChanges: boolean, close: () => void) => {
      if (!hasChanges) {
        close();
        return;
      }
      modal.confirm({
        title: '放弃未保存的修改？',
        content: '关闭后，这次编辑的内容无法恢复。',
        okText: '放弃修改',
        okType: 'danger',
        cancelText: '继续编辑',
        onOk: close,
      });
    },
    [modal],
  );
}
