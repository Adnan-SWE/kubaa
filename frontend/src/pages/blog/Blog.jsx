import { useState } from 'react'
import './Blog.css'
// Mock data
const initialPosts = [
  { id: 1, title: "How we redesigned our design system from scratch", author: "Sarah Chen", category: "Design", status: "Published", views: 8420, likes: 312, comments: 48 },
  { id: 2, title: "The future of remote collaboration in 2026", author: "James Wright", category: "Culture", status: "Published", views: 5210, likes: 198, comments: 27 },
  { id: 3, title: "Building accessible interfaces — a practical guide", author: "Mia Rodriguez", category: "Engineering", status: "Draft", views: 0, likes: 0, comments: 0 },
  { id: 4, title: "Lessons from scaling our team to 100 people", author: "Alex Park", category: "Leadership", status: "Scheduled", views: 0, likes: 0, comments: 0 },
]

const overviewStats = [
  { label: "Total Posts", value: "96" },
  { label: "Total Views", value: "184K" },
  { label: "Engagement", value: "4.8%" },
  { label: "Avg. Read Time", value: "5m 12s" },
]

const statusBadgeClass = {
  "Published": "badge-published",
  "Scheduled": "badge-scheduled",
  "Draft": "badge-draft",
}

export default function Blog() {
  const [posts, setPosts] = useState(initialPosts)

  // Helper to get author initials
  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').slice(0, 2)
  }

  const deletePost = (id) => {
    if (window.confirm("Delete this blog post? This action cannot be undone.")) {
      setPosts(posts.filter(p => p.id !== id))
    }
  }

  return (
    <div className="blog-page">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2>Blog</h2>
          <p className="text-muted">Author and publish long-form articles.</p>
        </div>
        <button className="btn-primary" onClick={() => alert("Write new post form")}>
          ➕ Write Post
        </button>
      </div>

      {/* Overview Stats Cards */}
      <div className="stats-grid">
        {overviewStats.map(stat => (
          <div key={stat.label} className="stat-card">
            <p className="stat-label">{stat.label}</p>
            <p className="stat-value">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Blog Posts Grid */}
      <div className="posts-grid">
        {posts.map(post => (
          <div key={post.id} className="post-card">
            {/* Header image area with gradient */}
            <div className={`post-header ${getGradientClass(post.id)}`}>
              <span className="post-image-icon">📝</span>
              <span className={`status-badge ${statusBadgeClass[post.status]}`}>
                {post.status}
              </span>
            </div>

            {/* Content */}
            <div className="post-content">
              <span className="category-badge">{post.category}</span>
              <h3 className="post-title">{post.title}</h3>

              {/* Footer with author and metrics */}
              <div className="post-footer">
                <div className="author-info">
                  <div className="author-avatar">{getInitials(post.author)}</div>
                  <span className="author-name">{post.author}</span>
                </div>
                <div className="post-metrics">
                  <span className="metric" title="Views">👁 {post.views.toLocaleString()}</span>
                  <span className="metric" title="Likes">❤️ {post.likes.toLocaleString()}</span>
                  <span className="metric" title="Comments">💬 {post.comments}</span>
                </div>
              </div>

              {/* Action buttons (optional, matches other pages) */}
              <div className="post-actions">
                <button className="icon-btn" onClick={() => alert(`View: ${post.title}`)} title="View">
                  👁
                </button>
                <button className="icon-btn" onClick={() => alert(`Edit: ${post.title}`)} title="Edit">
                  ✏️
                </button>
                <button className="icon-btn delete-btn" onClick={() => deletePost(post.id)} title="Delete">
                  🗑️
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  )
}

// Helper to assign a gradient class based on post id
function getGradientClass(id) {
  const gradients = ['gradient-1', 'gradient-2', 'gradient-3', 'gradient-4']
  return gradients[(id - 1) % gradients.length]
}