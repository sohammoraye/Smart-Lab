import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import Patient from './pages/Patient';
import Analyzer from './pages/Analyzer';
import Results from './pages/Results';
import Reports from './pages/Reports';
import Billing from './pages/Billing';
import ReportPage from "./pages/ReportPage";
import Reagents from "./pages/Reagents";
import History from "./pages/History";
import './App.css'
// Private Route Component
const PrivateRoute = ({ children }) => {
  const user = localStorage.getItem('user');
  return user ? children : <Navigate to="/" />;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/home" element={
          <PrivateRoute>
            <Home />
          </PrivateRoute>
        } />
        <Route path="/patient" element={
          <PrivateRoute>
            <Patient />
          </PrivateRoute>
        } />
        <Route path="/analyzer" element={
          <PrivateRoute>
            <Analyzer />
          </PrivateRoute>
        } />
        <Route path="/results" element={
          <PrivateRoute>
            <Results />
          </PrivateRoute>
        } />
        <Route path="/reports" element={
          <PrivateRoute>
            <Reports />
          </PrivateRoute>
        } />
        <Route path="/billing" element={
          <PrivateRoute>
           <Billing />
          </PrivateRoute>
        } />
        <Route path="/reagents" element={
          <PrivateRoute>
            <Reagents />
          </PrivateRoute>
        } />
        <Route path="/history" element={
          <PrivateRoute>
            <History />
          </PrivateRoute>
        } />
        <Route path="/report" element={
          <PrivateRoute>
            <ReportPage />
          </PrivateRoute>
        } />
      </Routes>
    </BrowserRouter>
  );
}

export default App;