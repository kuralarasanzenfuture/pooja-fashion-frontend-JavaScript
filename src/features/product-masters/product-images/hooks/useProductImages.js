import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import imageService from "../services/imageService.js";

const invalidateImageGraphs = (queryClient) => {
  queryClient.invalidateQueries({ queryKey: queryKeys.productImages.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
};

export const useProductImagesList = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productImages.list(params),
    queryFn: () => imageService.getImages(params),
    placeholderData: (prev) => prev,
    ...options,
  });
};

export const useUploadImageMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: imageService.uploadImage,
    onSuccess: () => invalidateImageGraphs(queryClient),
  });
};

export const useUpdateImageMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => imageService.updateImage(id, data),
    onSuccess: () => invalidateImageGraphs(queryClient),
  });
};

export const useToggleImageStatusMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => imageService.updateImageStatus(id, is_active),
    onSuccess: () => invalidateImageGraphs(queryClient),
  });
};

export const useSetPrimaryImageMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => imageService.setPrimaryImage(id),
    onSuccess: () => invalidateImageGraphs(queryClient),
  });
};

export const useReorderImagesMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items) => imageService.reorderImages(items),
    onSuccess: () => invalidateImageGraphs(queryClient),
  });
};

export const useDeleteImageMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => imageService.deleteImage(id),
    onSuccess: () => invalidateImageGraphs(queryClient),
  });
};
