import { useState, useCallback } from 'react';
import { api } from '../utils/api';

/**
 * Hook for document upload and listing.
 */
export function useDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listDocuments();
      setDocuments(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const uploadDocument = useCallback(async (file) => {
    setLoading(true);
    setError(null);
    try {
      const doc = await api.uploadDocument(file);
      setDocuments(prev => [doc, ...prev]);
      return doc;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteDocument = useCallback(async (id) => {
    try {
      await api.deleteDocument(id);
      setDocuments(prev => prev.filter(d => d.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  return { documents, loading, error, fetchDocuments, uploadDocument, deleteDocument };
}
