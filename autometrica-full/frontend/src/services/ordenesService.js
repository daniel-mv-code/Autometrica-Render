// src/services/ordenesService.js
import api from "./api";

export const getOrdenes = async (params) => {
  const res = await api.get("/ordenes/", { params });
  return res.data;
};

export const getOrdenById = async (id) => {
  const res = await api.get(`/ordenes/${id}`);
  return res.data;
};

export const getOrdenPorNumero = async (numero) => {
  const res = await api.get(`/ordenes/numero/${numero}`);
  return res.data;
};

export const crearOrden = async (datos) => {
  const res = await api.post("/ordenes/", datos);
  return res.data;
};

export const actualizarOrden = async (id, datos) => {
  const res = await api.put(`/ordenes/${id}`, datos);
  return res.data;
};

export const eliminarOrden = async (id) => {
  const res = await api.delete(`/ordenes/${id}`);
  return res.data;
};

export const subirFotoOrden = async (id, archivo) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = reader.result;
        const res = await api.post(`/ordenes/${id}/fotos`, {
          imagen_base64: base64,
          nombre_archivo: archivo.name,
        });
        resolve(res.data);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error(reader.error?.message || 'Error al leer el archivo de imagen'));
    reader.readAsDataURL(archivo);
  });
};



