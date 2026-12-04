type ZodErrorData = {
  formErrors: string[];
  fieldErrors: Record<string, string[] | undefined>;
};

export type TrpcErrorLike = {
  message: string;
  data?: {
    zodError?: ZodErrorData | null;
    httpStatus?: number;
  } | null;
};

// 入参校验失败时取第一条字段错误，以「字段名：原因」展示；
// 业务错误用服务端 message，服务端异常（5xx）与网络错误用兜底文案
export function trpcErrorMessage(
  err: TrpcErrorLike,
  fallback: string,
  labels: Record<string, string> = {},
): string {
  const zodError = err.data?.zodError;
  if (zodError) {
    for (const [field, messages] of Object.entries(zodError.fieldErrors)) {
      const first = messages?.[0];
      if (first) return `${labels[field] ?? field}：${first}`;
    }
    const formError = zodError.formErrors[0];
    if (formError) return formError;
  }
  const status = err.data?.httpStatus;
  if (status === undefined || status >= 500) return fallback;
  return err.message || fallback;
}
