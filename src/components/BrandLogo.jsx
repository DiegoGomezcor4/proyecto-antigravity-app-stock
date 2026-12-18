export function BrandLogo({ size = 'md', subtitle = '', align = 'left' }) {
    const iconSizes = {
        sm: 40,
        md: 48,
        lg: 56,
    };

    const iconSize = iconSizes[size] || iconSizes.md;

    return (
        <div className={`brand-logo brand-logo--${size} brand-logo--${align}`}>
            <img
                src="/geeksy-logo.svg"
                alt="Logo GeeksyStockWeb"
                className="brand-logo__icon"
                width={iconSize}
                height={iconSize}
            />
            <div className="brand-logo__text-group">
                <span className="brand-logo__title">
                    <span className="brand-logo__geeksy">Geeksy</span>
                    <span className="brand-logo__stockweb">StockWeb</span>
                </span>
                {subtitle && <span className="brand-logo__subtitle">{subtitle}</span>}
            </div>
        </div>
    );
}
