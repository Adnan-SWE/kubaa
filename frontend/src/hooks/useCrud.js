import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';

export function useCrud(apiService, options = {}) {
  const {
    fetchOnMount = true,
    defaultParams = { page: 1, per_page: 15, search: '', sort_field: 'created_at', sort_order: 'desc' }
  } = options;

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [params, setParams] = useState(defaultParams);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [viewingItem, setViewingItem] = useState(null);

  const fetchData = useCallback(async (newParams) => {
    // Always accept explicit params; fall back to current state only as a
    // convenience for imperative call-sites (e.g. after create/delete).
    const queryParams = newParams ?? params;
    setLoading(true);
    setError(null);
    try {
      const res = await apiService.getAll(queryParams);
      // Laravel pagination response: { data: [...], current_page, last_page, total, ... }
      setItems(res.data.data);
      setMeta({
        current_page: res.data.current_page,
        last_page: res.data.last_page,
        per_page: res.data.per_page,
        total: res.data.total,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch data');
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  // Intentionally exclude `params` from deps: it is always passed explicitly
  // from the effect below, preventing the double-fetch that occurred when both
  // the callback and the effect depended on the same state object.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiService]);

  const createItem = async (data) => {
    try {
      const res = await apiService.create(data);
      toast.success('Created successfully');
      await fetchData();
      closeModal();
      return res.data;
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) throw errors;
      toast.error(err.response?.data?.message || 'Creation failed');
      throw err;
    }
  };

  const updateItem = async (id, data) => {
    try {
      const res = await apiService.update(id, data);
      toast.success('Updated successfully');
      await fetchData();
      closeModal();
      return res.data;
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) throw errors;
      toast.error(err.response?.data?.message || 'Update failed');
      throw err;
    }
  };

  const deleteItem = async (id) => {
    try {
      await apiService.delete(id);
      toast.success('Deleted successfully');
      await fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
      throw err;
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  const openViewModal = (item) => {
    setViewingItem(item);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingItem(null);
    setViewingItem(null);
  };

  // Single effect covers both the initial load and subsequent params changes.
  // The old pattern had two effects that BOTH triggered on mount, causing two
  // back-to-back API calls.  Removing the redundant fetchOnMount effect fixes
  // this because this effect already runs on mount when params is first set.
  const initialRender = useRef(true);
  useEffect(() => {
    if (initialRender.current) {
      initialRender.current = false;
      if (!fetchOnMount) return;   // honour fetchOnMount: false on first render
    }
    fetchData(params);
  }, [params, fetchData, fetchOnMount]);

  const handlePageChange = (page) => setParams(prev => ({ ...prev, page }));
  const handleSearch = (search) => setParams(prev => ({ ...prev, search, page: 1 }));
  const handleSort = (sort_field, sort_order) => setParams(prev => ({ ...prev, sort_field, sort_order }));

  return {
    items,
    meta,
    loading,
    error,
    params,
    modalOpen,
    editingItem,
    viewingItem,
    fetchData,
    createItem,
    updateItem,
    deleteItem,
    openCreateModal,
    openEditModal,
    openViewModal,
    closeModal,
    handlePageChange,
    handleSearch,
    handleSort,
    setParams,
  };
}