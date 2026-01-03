interface HeroProps {
  title: string;
  subtitle: string;
}

export function Hero({ title, subtitle }: HeroProps): string {
  return `
    <section class="hero">
      <div class="container">
        <div class="hero__content">
          <h1 class="hero__title">${title}</h1>
          <p class="hero__subtitle">${subtitle}</p>
        </div>
      </div>
    </section>
  `;
}
