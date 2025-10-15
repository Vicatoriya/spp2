export default function Filter({ filter, setFilter }) {
  const handleChange = (e) => setFilter(e.target.value);

  return (
    <form className="filter-form" style={{ display: 'flex', gap: '10px' }}>
      <select value={filter} onChange={handleChange} style={{ flexGrow: 1 }}>
        <option value="all">Все</option>
        <option value="pending">Ожидают</option>
        <option value="in-progress">В процессе</option>
        <option value="completed">Выполнена</option>
      </select>
    </form>
  );
}
