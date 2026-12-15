export default function BrandLoader({ label = 'Carregando…' }) {
  return (
    <div className="route-loading brand-loader" role="status">
      <img
        className="brand-loader__logo"
        src={`${import.meta.env.BASE_URL}assets/brand/bomfim-cargas.webp`}
        width="150"
        height="48"
        alt=""
      />
      <span className="brand-loader__track" aria-hidden="true">
        <span />
      </span>
      <span className="visually-hidden">{label}</span>
    </div>
  )
}
