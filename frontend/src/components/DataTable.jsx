export default function DataTable({ columns, data, actions, onEdit, onDelete, onView }) {
  return (
    <div className="table-responsive">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col.key} className={col.className}>{col.label}</th>
            ))}
            {actions && <th className="text-right">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.map(item => (
            <tr key={item.id}>
              {columns.map(col => (
                <td key={col.key} className={col.className}>
                  {col.render ? col.render(item) : item[col.key]}
                </td>
              ))}
              {actions && (
                <td className="text-right">
                  {onView && <button className="icon-btn" onClick={() => onView(item)}>👁</button>}
                  {onEdit && <button className="icon-btn" onClick={() => onEdit(item)}>✏️</button>}
                  {onDelete && <button className="icon-btn delete-btn" onClick={() => onDelete(item.id)}>🗑️</button>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}