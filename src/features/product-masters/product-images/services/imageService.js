import api from "../../../../config/api.js";

const BASE_URL = "/product-master/product-images";

export const getImages = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const uploadImage = async ({
  company_id,
  product_id,
  variant_id = null,
  file = null,
  image_url = "",
  alt_text = "",
  display_order = 0,
  is_primary = false,
  is_active = true,
}) => {
  if (file) {
    const fd = new FormData();
    // Append identity fields before file so multer resolves storage directory cleanly
    fd.append("company_id", String(company_id));
    fd.append("product_id", String(product_id));
    if (variant_id) fd.append("variant_id", String(variant_id));
    if (alt_text && String(alt_text).trim()) fd.append("alt_text", String(alt_text).trim());
    fd.append("display_order", String(Number(display_order ?? 0)));
    fd.append("is_primary", String(Boolean(is_primary)));
    fd.append("is_active", String(Boolean(is_active)));
    fd.append("image", file);

    const response = await api.post(BASE_URL, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  }

  const response = await api.post(BASE_URL, {
    company_id: Number(company_id),
    product_id: Number(product_id),
    variant_id: variant_id ? Number(variant_id) : null,
    image_url: String(image_url || "").trim(),
    alt_text: alt_text && String(alt_text).trim() ? String(alt_text).trim() : null,
    display_order: Number(display_order ?? 0),
    is_primary: Boolean(is_primary),
    is_active: Boolean(is_active),
  });
  return response.data;
};

export const updateImage = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updateImageStatus = async (id, is_active) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active });
  return response.data;
};

export const setPrimaryImage = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/set-primary`);
  return response.data;
};

export const reorderImages = async (items = []) => {
  const response = await api.post(`${BASE_URL}/reorder`, { items });
  return response.data;
};

export const deleteImage = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getImages,
  uploadImage,
  updateImage,
  updateImageStatus,
  setPrimaryImage,
  reorderImages,
  deleteImage,
};
