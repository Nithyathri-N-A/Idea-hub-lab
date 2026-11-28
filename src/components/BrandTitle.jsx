function BrandTitle() {
  const words = ['IDEA', 'LAB', 'HUB'];

  return (
    <h1 className="auth-showcase-title" aria-label="IDEA LAB HUB">
      {words.map((word, wordIdx) => (
        <span key={word} className="brand-word">
          {word.split('').map((char, charIdx) => {
            const isInitial = charIdx === 0;
            return (
              <span
                key={`${word}-${charIdx}`}
                className={`brand-letter${
                  isInitial ? ` brand-letter--initial brand-letter--initial-${wordIdx}` : ''
                }`}
              >
                {char}
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

export default BrandTitle;
