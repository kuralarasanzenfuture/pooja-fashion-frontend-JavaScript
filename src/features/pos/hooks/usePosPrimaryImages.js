import { useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import imageService from "../../product-masters/product-images/services/imageService.js";
import { normalizeProductImageUrl } from "../../product-masters/products/utils/productHelper.js";

const extractImageRows = (resp) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  if (Array.isArray(resp.images)) return resp.images;
  return [];
};

const fetchAllPrimaryImages = async (companyId = "") => {
  const baseParams = {
    limit: 100,
    is_active: true,
    sortBy: "display_order",
    sortOrder: "asc",
    ...(companyId ? { company_id: Number(companyId) } : {}),
  };

  const firstPage = await imageService.getImages({ ...baseParams, page: 1 });
  const rows = [...extractImageRows(firstPage)];
  const totalPages = Math.min(
    Number(firstPage?.meta?.totalPages ?? firstPage?.pagination?.totalPages ?? 1),
    10
  );

  if (totalPages > 1) {
    const restPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        imageService.getImages({ ...baseParams, page: i + 2 })
      )
    );
    restPages.forEach((resp) => {
      rows.push(...extractImageRows(resp));
    });
  }

  return rows;
};

/**
 * Resolves active primary product/variant images for fast lookup in POS catalog, cart & receipts.
 */
export const usePosPrimaryImages = (companyId = "", options = {}) => {
  const normalizedCompanyId = companyId ? String(companyId) : "";

  const query = useQuery({
    queryKey: [...queryKeys.productImages.all, "posPrimaryMap", normalizedCompanyId || "all"],
    queryFn: () => fetchAllPrimaryImages(normalizedCompanyId),
    staleTime: 1000 * 60 * 5,
    enabled: options.enabled !== false,
  });

  const primaryMaps = useMemo(() => {
    const byVariantId = {};
    const byProductId = {};
    const rows = Array.isArray(query.data) ? query.data : [];

    const sortedRows = [...rows].sort(
      (a, b) => Number(Boolean(b?.is_primary)) - Number(Boolean(a?.is_primary))
    );

    for (const row of sortedRows) {
      if (!row || row.is_active === false) continue;
      const url = normalizeProductImageUrl(row.image_url);
      if (!url) continue;

      if (row.variant_id != null && row.variant_id !== "") {
        const vid = String(row.variant_id);
        if (!byVariantId[vid]) byVariantId[vid] = url;
      } else if (row.product_id != null && row.product_id !== "") {
        const pid = String(row.product_id);
        if (!byProductId[pid]) byProductId[pid] = url;
      }
    }

    return { byVariantId, byProductId };
  }, [query.data]);

  const resolvePrimaryImage = useCallback(
    (item) => {
      if (!item) return null;

      const directUrl = normalizeProductImageUrl(
        item.primary_image_url || item.default_image || item.image_url
      );
      if (directUrl) return directUrl;

      const vid = item.variant_id != null && item.variant_id !== "" ? String(item.variant_id) : "";
      if (vid && primaryMaps.byVariantId[vid]) {
        return primaryMaps.byVariantId[vid];
      }

      const pid = item.product_id != null && item.product_id !== "" ? String(item.product_id) : "";
      if (pid && primaryMaps.byProductId[pid]) {
        return primaryMaps.byProductId[pid];
      }

      return null;
    },
    [primaryMaps]
  );

  return {
    ...query,
    primaryMaps,
    resolvePrimaryImage,
  };
};
