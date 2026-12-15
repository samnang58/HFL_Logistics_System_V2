import React, { useEffect, useState } from 'react';
import { API_URL, AUTH_TOKEN_KEY } from '../api/apiClient.js';

// Photos are served by the authenticated HFL API, not through a public folder.
export default function StaffAvatar({ id, name, hasAvatar, version, className = 'w-10 h-10' }) {
  const [image, setImage] = useState(null);
  const fallback = String(name || '?').trim().slice(0, 1).toUpperCase() || '?';
  useEffect(() => {
    let active = true;
    let objectUrl = null;
    setImage(null);
    const token = sessionStorage.getItem(AUTH_TOKEN_KEY);
    if (!id || !hasAvatar || !token) return () => { active = false; };
    const controller = new AbortController();
    (async () => {
      try {
        const response = await fetch(`${API_URL}/users/${encodeURIComponent(id)}/avatar`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'image/*' },
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!response.ok) return;
        const blob = await response.blob();
        if (!blob.type.startsWith('image/')) return;
        const url = URL.createObjectURL(blob);
        if (!active) { URL.revokeObjectURL(url); return; }
        objectUrl = url;
        setImage(url);
      } catch (_error) {
        // Use initials if the photo is unavailable or the request is cancelled.
      }
    })();
    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, hasAvatar, version]);

  return (
    <div className={`${className} rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center overflow-hidden shrink-0`}>
      {image ? (
        <img src={image} alt={`${name || 'Staff'} profile`} className="w-full h-full object-cover" />
      ) : (
        <span className="text-blue-700 font-semibold select-none" aria-label="No profile photo">{fallback}</span>
      )}
    </div>
  );
}
