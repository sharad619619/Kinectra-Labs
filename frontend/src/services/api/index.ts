import { customFetch } from "./custom-fetch";
import { useMutation, useQueryClient, type UseMutationOptions } from "@tanstack/react-query";

export * from "./generated/api";
export * from "./generated/api.schemas";
export { setBaseUrl, setAuthTokenGetter } from "./custom-fetch";
export type { AuthTokenGetter } from "./custom-fetch";

// =============================================================================
// Extended Session API Operations: Deletion and Coach Reviews
// =============================================================================

export interface SessionReviewInput {
  coachConfirmation?: "confirmed" | "overruled" | null;
  feedbackText?: string;
  recommendations?: string[];
  coachId?: string;
}

export const deleteSession = async (sessionId: string): Promise<{ success: boolean; id: string }> => {
  return customFetch<{ success: boolean; id: string }>(`/api/session/${sessionId}`, {
    method: "DELETE",
  });
};

export const useDeleteSession = (options?: {
  mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteSession>>, Error, { sessionId: string }>;
}) => {
  const queryClient = useQueryClient();
  const mutationOptions = options?.mutation;

  return useMutation({
    mutationKey: ["deleteSession"],
    mutationFn: ({ sessionId }: { sessionId: string }) => deleteSession(sessionId),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["/api/session"] });
      mutationOptions?.onSuccess?.(data, variables, context);
    },
    ...mutationOptions,
  });
};

export const updateSessionReview = async (
  sessionId: string,
  data: SessionReviewInput
): Promise<{ success: boolean; session?: any }> => {
  return customFetch<{ success: boolean; session?: any }>(`/api/session/${sessionId}/review`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
};

export const useUpdateSessionReview = (options?: {
  mutation?: UseMutationOptions<
    Awaited<ReturnType<typeof updateSessionReview>>,
    Error,
    { sessionId: string; data: SessionReviewInput }
  >;
}) => {
  const queryClient = useQueryClient();
  const mutationOptions = options?.mutation;

  return useMutation({
    mutationKey: ["updateSessionReview"],
    mutationFn: ({ sessionId, data }: { sessionId: string; data: SessionReviewInput }) =>
      updateSessionReview(sessionId, data),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["/api/session"] });
      mutationOptions?.onSuccess?.(data, variables, context);
    },
    ...mutationOptions,
  });
};
