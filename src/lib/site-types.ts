/** Shape of the site content passed from Astro to the Lewis 2000 shell. */
export interface SiteData {
  readonly about: string;
  readonly skills: ReadonlyArray<{
    readonly category: string;
    readonly items: readonly string[];
  }>;
  readonly projects: ReadonlyArray<{
    readonly title: string;
    readonly description: string;
    readonly tags: readonly string[];
    readonly github?: string;
    readonly demo?: string;
    readonly body: string;
    readonly featuredOrder?: number;
    readonly image?: string;
    readonly year?: number | string;
    readonly status?: string;
    readonly role?: string;
    readonly highlights?: readonly string[];
    readonly media?: ReadonlyArray<{
      readonly src: string;
      readonly alt: string;
      readonly kind?: "image" | "video" | "gif";
      readonly poster?: string;
    }>;
  }>;
  readonly garden: ReadonlyArray<{
    readonly slug: string;
    readonly title: string;
    readonly date: string;
    readonly tags: readonly string[];
    readonly type: "post" | "note";
    readonly body: string;
  }>;
  readonly contact: {
    readonly email: string;
    readonly github: string;
    readonly twitter: string;
  };
  readonly resume: string;
}
