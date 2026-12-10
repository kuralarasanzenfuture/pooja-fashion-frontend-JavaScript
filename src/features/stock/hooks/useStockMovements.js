import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/stockMovementService.js";

export const useStockMovements = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockMovements.list(params),
    queryFn: () => service.getStockMovements(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useVariantStockCard = (variantId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockMovements.variantCard(variantId, params),
    queryFn: () => service.getVariantStockCard(variantId, params),
    enabled: Boolean(variantId) && options.enabled !== false,
    ...options,
  });

export const useCreateStockMovement = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createStockMovement(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.stockMovements.all });
      qc.invalidateQueries({ queryKey: queryKeys.stockBalances.all });
      qc.invalidateQueries({ queryKey: queryKeys.stockLocations.all });
    },
  });
};
