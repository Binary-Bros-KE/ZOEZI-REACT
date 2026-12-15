import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

import DashboardSidebar from '../DashboardSidebar'
import ProfileTab from '../components/ProfileTab'
import SettingsTab from '../components/SettingsTab'
import CPDHistoryTab from '../components/CPDHistoryTab'

const API_BASE_URL = import.meta.env.VITE_SERVER_URL

export default function UserDashboard() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('profile')
  const [userData, setUserData] = useState(null)
  const [editData, setEditData] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingPage, setIsLoadingPage] = useState(true)

  // Load user data from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    if (!storedUser) {
      toast.error('Please login first')
      navigate('/login')
      return
    }

    try {
      const user = JSON.parse(storedUser)
      setUserData(user)
      setEditData(user)
    } catch (error) {
      console.error('Error loading user data:', error)
      toast.error('Failed to load user data')
      navigate('/login')
    } finally {
      setIsLoadingPage(false)
    }
  }, [navigate])

  const handleLogout = () => {
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    toast.success('Logged out successfully!')
    navigate('/')
  }

  if (isLoadingPage) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4" style={{ backgroundColor: 'var(--color-background-light, #fafaf8)' }}>
        <div className="w-10 h-10 border-4 rounded-full animate-spin" style={{ borderColor: 'var(--color-text-light)', borderTopColor: 'var(--color-primary-gold)' }}></div>
        <p className="font-medium" style={{ color: 'var(--color-primary-brown)' }}>Loading dashboard...</p>
      </div>
    )
  }

  if (!userData) {
    return null
  }

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: 'var(--color-background-light, #fafaf8)' }}>
      {/* Sidebar - Fixed on desktop, mobile menu on tablet/mobile */}
      <DashboardSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        userData={userData}
        onLogout={handleLogout}
      />

      {/* Main Content */}
      <main className="flex-1 md:ml-72 p-4 sm:p-6 md:p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto">

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <ProfileTab
              userData={userData}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              editData={editData}
              setEditData={setEditData}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
            />
          )}

          {/* CPD Records Tab */}
          {activeTab === 'cpd' && userData.verified && <CPDHistoryTab user={userData} />}

          {/* Settings Tab */}
          {activeTab === 'settings' && <SettingsTab userData={userData} />}
        </div>
      </main>
    </div>
  )
}
