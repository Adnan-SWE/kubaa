import { useState } from 'react'
import './Category.css'

// Mock data
const initialCategories = [
  { id: 1, name: "Web Development", slug: "web-development", items: 42, status: "Active" },
  { id: 2, name: "Design", slug: "design", items: 28, status: "Active" },
  { id: 3, name: "Marketing", slug: "marketing", items: 19, status: "Active" },
  { id: 4, name: "Photography", slug: "photography", items: 12, status: "Inactive" },
  { id: 5, name: "Branding", slug: "branding", items: 24, status: "Active" },
  { id: 6, name: "E-commerce", slug: "ecommerce", items: 31, status: "Active" },
]

const stats = [
  { label: "Total Categories", value: "24" },
  { label: "Active", value: "21" },
  { label: "Items Categorized", value: "1,284" },
  { label: "Empty Categories", value: "3" },
]

export default function CategoryPage() {
  const [categories, setCategories] = useState(initialCategories)
  const [searchTerm, setSearchTerm] = useState("")

  const filteredCategories = categories.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.slug.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const deleteCategory = (id) => {
    if (window.confirm("Delete this category? This may affect associated items.")) {
      setCategories(categories.filter(c => c.id !== id))
    }
  }

  return (
    <div className="category-page">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2>Categories</h2>
          <p className="text-muted">Organize content into structured categories.</p>
        </div>
        <button className="btn-primary" onClick={() => alert("Add category form")}>
          ➕ Add Category
        </button>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        {stats.map(stat => (
          <div key={stat.label} className="stat-card">
            <div className="stat-icon">📂</div>
            <div>
              <p className="stat-label">{stat.label}</p>
              <p className="stat-value">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Card (table) */}
      <div className="table-card">
        {/* Toolbar */}
        <div className="table-toolbar">
          <div className="search-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search categories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          <button className="btn-secondary" onClick={() => alert("Filter options")}>
            Filter
          </button>
        </div>

        {/* Table */}
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Slug</th>
                <th className="text-right">Items</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan="5" className="empty-row">No categories found</td>
                </tr>
              ) : (
                filteredCategories.map(cat => (
                  <tr key={cat.id}>
                    <td className="font-medium">{cat.name}</td>
                    <td className="slug-cell">/{cat.slug}</td>
                    <td className="text-right numeric">{cat.items}</td>
                    <td>
                      <span className={`status-badge status-${cat.status.toLowerCase()}`}>
                        {cat.status}
                      </span>
                    </td>
                    <td className="text-right">
                      <button className="icon-btn" onClick={() => alert(`Edit ${cat.name}`)} title="Edit">
                        ✏️
                      </button>
                      <button className="icon-btn delete-btn" onClick={() => deleteCategory(cat.id)} title="Delete">
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>


    </div>
  )
}