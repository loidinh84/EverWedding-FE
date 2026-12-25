import api from "./api.js";

export const getAlbums = async (weddingId) => {
  const response = await api.get("/albums", {
    params: { wedding_id: weddingId },
  });
  return response.data?.data ?? [];
};

export const getAlbumById = async (albumId, params = {}) => {
  const response = await api.get(`/albums/${albumId}`, { params });
  return response.data?.data ?? null;
};

export const createAlbum = async (weddingId, title) => {
  const response = await api.post("/albums", {
    wedding_id: weddingId,
    title,
  });
  return response.data?.data ?? null;
};

export const updateAlbum = async (albumId, title) => {
  const response = await api.patch(`/albums/${albumId}`, { title });
  return response.data?.data ?? null;
};

export const deleteAlbum = async (albumId) => {
  const response = await api.delete(`/albums/${albumId}`);
  return response.data;
};

export const addPhotoToAlbum = async (
  albumId,
  { file = null, url = null, caption = "", is_approved = true } = {}
) => {
  if (file) {
    const formData = new FormData();
    formData.append("image", file);
    if (caption) formData.append("caption", caption);
    formData.append("is_approved", String(Boolean(is_approved)));
    const response = await api.post(`/albums/${albumId}/photos`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data?.data ?? null;
  }

  const response = await api.post(`/albums/${albumId}/photos`, {
    url,
    caption: caption || null,
    is_approved: Boolean(is_approved),
  });
  return response.data?.data ?? null;
};

export const moderatePhoto = async (photoId, { is_approved, caption } = {}) => {
  const payload = {
    is_approved: Boolean(is_approved),
    ...(caption !== undefined ? { caption } : {}),
  };
  const response = await api.patch(`/albums/photos/${photoId}/moderate`, payload);
  return response.data?.data ?? null;
};

export const deletePhoto = async (photoId) => {
  const response = await api.delete(`/albums/photos/${photoId}`);
  return response.data;
};

export const getModerationQueue = async (weddingId, filter = "all") => {
  const response = await api.get("/albums/moderation/queue", {
    params: { wedding_id: weddingId, filter },
  });
  return response.data?.data ?? null;
};

export const getPhotoReports = async (weddingId, status = undefined) => {
  const response = await api.get("/albums/reports", {
    params: {
      wedding_id: weddingId,
      ...(status ? { status } : {}),
    },
  });
  return response.data?.data ?? [];
};

export const resolvePhotoReport = async (
  reportId,
  { status = "resolved", hidePhoto = false, deletePhoto = false } = {}
) => {
  const response = await api.patch(`/albums/reports/${reportId}`, {
    status,
    hidePhoto: Boolean(hidePhoto),
    deletePhoto: Boolean(deletePhoto),
  });
  return response.data;
};

export const getPublicAlbums = async (slug) => {
  const response = await api.get(`/albums/public/${encodeURIComponent(slug)}`);
  return response.data?.data ?? { wedding: null, albums: [] };
};

export const uploadPublicGuestPhoto = async (
  slug,
  albumId,
  { file, caption = "", invite_token = "" } = {}
) => {
  const formData = new FormData();
  formData.append("image", file);
  if (caption) formData.append("caption", caption);
  if (invite_token) formData.append("invite_token", invite_token);
  const response = await api.post(
    `/albums/public/${encodeURIComponent(slug)}/${albumId}/photos`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return response.data;
};

export const reportPublicPhoto = async (photoId, { reporter_name, reason }) => {
  const response = await api.post(`/albums/public/photos/${photoId}/report`, {
    reporter_name: reporter_name || null,
    reason,
  });
  return response.data;
};

const albumApi = {
  getAlbums,
  getAlbumById,
  createAlbum,
  updateAlbum,
  deleteAlbum,
  addPhotoToAlbum,
  moderatePhoto,
  deletePhoto,
  getModerationQueue,
  getPhotoReports,
  resolvePhotoReport,
  getPublicAlbums,
  uploadPublicGuestPhoto,
  reportPublicPhoto,
};

export default albumApi;
