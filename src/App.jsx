import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StorefrontProvider } from './components/StorefrontContext.jsx';
import { Layout } from './components/Layout.jsx';
import { StorefrontPage } from './pages/StorefrontPage.jsx';
import { AdminPage } from './pages/AdminPage.jsx';

function StorefrontRoute({ page }) {
  return (
    <StorefrontProvider>
      <Layout>
        <StorefrontPage page={page} />
      </Layout>
    </StorefrontProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<StorefrontRoute page="home" />} />
        <Route path="/menu" element={<StorefrontRoute page="menu" />} />
        <Route path="/reels" element={<StorefrontRoute page="reels" />} />
        <Route path="/recipes" element={<StorefrontRoute page="recipes" />} />
        <Route path="/visit" element={<StorefrontRoute page="visit" />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/*" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
