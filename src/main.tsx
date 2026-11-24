import React from 'react';
import { createRoot } from 'react-dom/client';
import { Aplicacion } from './ui/Aplicacion';
import './estilos/tokens.css';
import './estilos/base.css';
createRoot(document.getElementById('root')!).render(<React.StrictMode><Aplicacion /></React.StrictMode>);