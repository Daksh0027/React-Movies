import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { ClerkProvider } from '@clerk/clerk-react'
import { dark } from '@clerk/themes'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
if (!PUBLISHABLE_KEY) {
  throw new Error('Add your Clerk Publishable Key to the .env file')
}

const clerkAppearance = {
  baseTheme: dark,
  variables: {
    colorPrimary: '#ffffff',
    colorBackground: '#141517',
    colorText: '#ffffff',
    colorTextSecondary: '#c3c4c7',
    colorInputBackground: '#0b0c0e',
    colorInputText: '#ffffff',
    borderRadius: '0.5rem',
    fontFamily: '"Inter Variable", sans-serif',
  },
  elements: {
    card: {
      backgroundColor: '#141517',
      border: '1px solid rgba(206, 206, 251, 0.1)',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
    },
    formButtonPrimary: {
      color: '#0b0c0e',
      backgroundColor: '#ffffff',
      '&:hover': { backgroundColor: '#dddddd' },
    },
    footerActionLink: {
      color: '#ffffff',
    },
    userButtonPopoverCard: {
      backgroundColor: '#141517',
    },
  },
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ClerkProvider publishableKey={PUBLISHABLE_KEY} appearance={clerkAppearance}>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/:mediaType/:mediaId/*" element={<App />} />
      </Routes>
    </ClerkProvider>
  </BrowserRouter>
)
