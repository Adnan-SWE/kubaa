import { useState } from 'react'
import './About.css'

export default function About() {
  // State for form fields
  const [companyName, setCompanyName] = useState("Aurora Studio")
  const [tagline, setTagline] = useState("Designing the future of work, together.")
  const [aboutUs, setAboutUs] = useState(
    "We are a multidisciplinary team building products that move people. Founded in 2018, we've grown to serve clients across four continents while staying small enough to care."
  )
  const [mission, setMission] = useState(
    "To make modern technology more accessible, more humane, and more useful for everyone."
  )
  const [vision, setVision] = useState(
    "A world where every product feels considered, intentional, and built with care for the people using it."
  )
  const [story, setStory] = useState(
    "It started with a simple idea: software should feel as good as it works. Over the years, that idea has shaped every decision we've made — from the way we hire to the way we ship."
  )

  const handleSave = () => {
    alert("Changes saved (demo)")
  }

  return (
    <div className="about-page">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2>About Page</h2>
          <p className="text-muted">Edit the company information shown on the public about page.</p>
        </div>
        <button className="btn-primary" onClick={handleSave}>
          💾 Save Changes
        </button>
      </div>

      {/* Two‑column layout */}
      <div className="about-layout">
        {/* Left column – main content */}
        <div className="left-column">
          {/* Company Overview */}
          <div className="form-card">
            <div className="card-header">
              <span className="card-icon">🏢</span>
              <h3 className="card-title">Company Overview</h3>
            </div>
            <div className="card-content">
              <div className="form-group">
                <label>Company Name</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label>Tagline</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label>About Us</label>
                <textarea
                  rows={6}
                  value={aboutUs}
                  onChange={(e) => setAboutUs(e.target.value)}
                  className="form-textarea"
                />
              </div>
            </div>
          </div>

          {/* Mission & Vision – two columns inside left column */}
          <div className="two-col-grid">
            <div className="form-card">
              <div className="card-header">
                <span className="card-icon">🎯</span>
                <h3 className="card-title">Mission</h3>
              </div>
              <div className="card-content">
                <textarea
                  rows={5}
                  value={mission}
                  onChange={(e) => setMission(e.target.value)}
                  className="form-textarea"
                />
              </div>
            </div>
            <div className="form-card">
              <div className="card-header">
                <span className="card-icon">👁️</span>
                <h3 className="card-title">Vision</h3>
              </div>
              <div className="card-content">
                <textarea
                  rows={5}
                  value={vision}
                  onChange={(e) => setVision(e.target.value)}
                  className="form-textarea"
                />
              </div>
            </div>
          </div>

          {/* Our Story */}
          <div className="form-card">
            <div className="card-header">
              <span className="card-icon">📖</span>
              <h3 className="card-title">Our Story</h3>
            </div>
            <div className="card-content">
              <textarea
                rows={8}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                className="form-textarea"
              />
            </div>
          </div>
        </div>

        {/* Right column – sidebar */}
        <div className="right-column">
          {/* Hero Image */}
          <div className="form-card">
            <div className="card-header">
              <span className="card-icon">🖼️</span>
              <h3 className="card-title">Hero Image</h3>
            </div>
            <div className="card-content">
              <div className="image-upload-placeholder">
                <div className="placeholder-content">
                  <span className="placeholder-icon">🖼️</span>
                  <p className="placeholder-text">Click to upload</p>
                </div>
              </div>
              <button className="btn-outline full-width" onClick={() => alert("Replace image")}>
                Replace Image
              </button>
            </div>
          </div>

          {/* Key Stats */}
          <div className="form-card">
            <div className="card-header">
              <span className="card-icon">📊</span>
              <h3 className="card-title">Key Stats</h3>
            </div>
            <div className="card-content stats-list">
              {[
                { label: "Years in business", value: "7+" },
                { label: "Team members", value: "32" },
                { label: "Projects delivered", value: "248" },
                { label: "Countries served", value: "18" }
              ].map(stat => (
                <div key={stat.label} className="stat-item">
                  <span className="stat-label">{stat.label}</span>
                  <span className="stat-value">{stat.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}