import styles from './PageIntro.module.css';

interface PageIntroProps {
  title: string;
  description?: string;
}

/** The page's display title (its only `h1`) with a one-line description under it. */
export function PageIntro({ title, description }: PageIntroProps) {
  return (
    <div className={styles.root}>
      <h1 className={styles.title}>{title}</h1>
      {description ? <p className={styles.description}>{description}</p> : null}
    </div>
  );
}
