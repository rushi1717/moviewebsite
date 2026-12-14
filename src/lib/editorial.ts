export interface GenreInfo {
  id: string;
  label: string;
  description: string;
  intro: string;
}

export const GENRES: Record<string, GenreInfo> = {
  action: {
    id: "28",
    label: "Action Movies",
    description: "High-octane stunts, martial arts, espionage, and big-screen action.",
    intro:
      "Action films are built around physical set pieces: chases, fights, stunts and large-scale spectacle. The genre runs from martial-arts classics and spy franchises to superhero tentpoles and the mass-action entertainers that fill Indian single-screen theatres. This page shows the action titles audiences are watching most right now. Open any film for its cast, runtime, trailer and where it can be streamed, rented or bought in India.",
  },
  adventure: {
    id: "12",
    label: "Adventure Movies",
    description: "Quests, exploration, survival journeys, and epic worlds.",
    intro:
      "Adventure cinema sends its characters on a journey: a quest, an expedition, a survival ordeal or a race across unfamiliar territory. It overlaps heavily with fantasy, action and family films, which is why many of the biggest box-office franchises sit here. Browse the most popular adventure titles below and use each film page to check ratings, cast and current streaming availability.",
  },
  animation: {
    id: "16",
    label: "Animation & Anime",
    description: "Animated features, family stories, and anime cinema.",
    intro:
      "Animation covers everything from computer-animated family features and hand-drawn studio films to Japanese anime. Although often associated with younger viewers, the format also produces mature, experimental and award-winning work. The list below is ordered by current audience popularity. Check each film page for the original language, runtime and where it is available to watch in India.",
  },
  comedy: {
    id: "35",
    label: "Comedy Movies",
    description: "Laugh-out-loud entertainers, satires, and light-hearted hits.",
    intro:
      "Comedy is one of the most widely watched genres, spanning romantic comedies, satire, slapstick, ensemble farces and dark humour. In India it is a staple of family viewing across Hindi, Tamil, Telugu and Malayalam cinema alike. Below are the comedies currently drawing the most attention. Each title links to its full cast list, audience rating and streaming options.",
  },
  crime: {
    id: "80",
    label: "Crime & Gangster",
    description: "Investigations, heists, syndicates, and gritty crime dramas.",
    intro:
      "Crime films follow lawbreakers, investigators or both: heists, gangster sagas, police procedurals and true-crime dramas. The genre often blends with thriller and drama, which gives it wide range in tone from slick and stylish to bleak and realistic. This page lists the crime titles that are most popular right now, with links to cast, trailers and where to watch.",
  },
  documentary: {
    id: "99",
    label: "Documentary Movies",
    description: "Non-fiction films on people, history, nature, music and society.",
    intro:
      "Documentaries present real events, people and ideas, from nature and science films to sports, music, politics and true stories. Many are released directly on streaming services, so availability changes often. Browse the documentaries drawing the most interest now, then open a title to see its runtime, rating and the platforms where it is currently listed.",
  },
  drama: {
    id: "18",
    label: "Drama Movies",
    description: "Character-driven stories, emotional arcs, and award contenders.",
    intro:
      "Drama is the broadest genre in cinema: character-driven stories about relationships, ambition, conflict and change. Most award-season contenders and many of the best-reviewed regional films fall under this label. The titles below are sorted by present-day popularity. Open any film to see who directed and starred in it, how audiences rated it and where it is streaming.",
  },
  fantasy: {
    id: "14",
    label: "Fantasy Movies",
    description: "Magic, myth, legends, and invented worlds.",
    intro:
      "Fantasy films build worlds where magic, myth or the supernatural are real, from sword-and-sorcery epics to modern fairy tales and mythological retellings. The genre has large franchises as well as quieter, imaginative standalone films. Below are the fantasy titles currently trending, each with cast details, trailer and streaming information.",
  },
  horror: {
    id: "27",
    label: "Horror Movies",
    description: "Supernatural chills, slashers, folk horror, and dark suspense.",
    intro:
      "Horror aims to unsettle, whether through supernatural dread, slashers, folk horror, psychological tension or creature features. Recent years have also seen horror blended with comedy and social commentary, including in Indian cinema. The list below shows the horror films that are most popular right now. Check each page for the audience rating, runtime and where to watch before you press play.",
  },
  mystery: {
    id: "9648",
    label: "Mystery Movies",
    description: "Whodunits, puzzles, and slow-burn investigations.",
    intro:
      "Mystery films hinge on a question the audience wants answered: who did it, what really happened, or what is being hidden. They range from classic whodunits to modern slow-burn investigations and often overlap with crime and thriller. Browse the most popular mysteries below and open a title for its cast, rating and streaming availability.",
  },
  romance: {
    id: "10749",
    label: "Romance Movies",
    description: "Love stories, dramas, and romantic comedies.",
    intro:
      "Romance films centre on love and relationships, from sweeping period love stories and bittersweet dramas to lighter romantic comedies. Songs and music play an especially large part in Indian romances. The titles below are ordered by current popularity, and each film page lists its cast, director, runtime and where to watch.",
  },
  "sci-fi": {
    id: "878",
    label: "Sci-Fi Movies",
    description: "Futuristic worlds, space travel, time loops, and speculative fiction.",
    intro:
      "Science fiction explores what might be: space travel, artificial intelligence, time loops, dystopias and first contact. The best examples use a speculative idea to say something about the present. This page lists the sci-fi films audiences are watching most now. Open a title to see its cast, runtime, user rating and streaming options in India.",
  },
  thriller: {
    id: "53",
    label: "Thriller Movies",
    description: "Edge-of-your-seat suspense, mysteries, and psychological twists.",
    intro:
      "Thrillers keep tension high through suspense, danger and plot twists, whether the threat is a killer, a conspiracy or a character's own mind. The genre pairs naturally with crime, mystery and action. Below are the thrillers that are most popular right now, each linking to its cast, trailer, rating and where to stream it.",
  },
  war: {
    id: "10752",
    label: "War & History Movies",
    description: "Battlefield epics, wartime dramas, and historical conflicts.",
    intro:
      "War films dramatise armed conflict and its human cost, from large battlefield epics to intimate stories of soldiers and civilians. Many are based on real events, so they often overlap with historical drama and biography. Browse the most popular war titles below and open a film for its cast, runtime, rating and streaming availability.",
  },
};

export const GENRE_SLUG_BY_ID: Record<string, string> = Object.fromEntries(
  Object.entries(GENRES).map(([slug, g]) => [g.id, slug]),
);

export interface LanguageInfo {
  code: string;
  label: string;
  subtitle: string;
  intro: string;
}

export const LANGUAGES: Record<string, LanguageInfo> = {
  hindi: {
    code: "hi",
    label: "Hindi Movies",
    subtitle: "Popular Hindi and Bollywood releases sorted by audience demand",
    intro:
      "Hindi-language cinema, often called Bollywood, is centred in Mumbai and is the largest film industry in India by audience reach. Its output ranges from big-budget family entertainers and action spectacles to independent dramas and comedies. This page lists the Hindi films that audiences are watching most right now. Each title links to its full cast, rating and legal streaming options.",
  },
  tamil: {
    code: "ta",
    label: "Tamil Movies",
    subtitle: "Top Kollywood and Tamil language movies",
    intro:
      "Tamil cinema, nicknamed Kollywood after Chennai's Kodambakkam neighbourhood, is one of India's biggest regional industries and has a loyal audience across South India, Sri Lanka, Singapore and Malaysia. It is known for star-driven action films as well as strong crime and drama writing. Browse the most popular Tamil releases below.",
  },
  telugu: {
    code: "te",
    label: "Telugu Movies",
    subtitle: "Top Tollywood and Telugu language releases",
    intro:
      "Telugu cinema, centred in Hyderabad and commonly called Tollywood, produces a very large number of films every year and has produced several pan-India hits in recent years. Expect everything from mass-action spectacles and mythological epics to romantic and family dramas. The list below shows the Telugu titles currently most in demand.",
  },
  malayalam: {
    code: "ml",
    label: "Malayalam Movies",
    subtitle: "Acclaimed and trending Malayalam cinema",
    intro:
      "Malayalam cinema from Kerala is widely admired for realistic storytelling, strong writing and character-led thrillers and dramas, often made on modest budgets. Its films have found a national audience through streaming with subtitles. Below are the Malayalam films that are most popular at the moment.",
  },
  kannada: {
    code: "kn",
    label: "Kannada Movies",
    subtitle: "Popular Sandalwood and Kannada films",
    intro:
      "Kannada cinema, based in Bengaluru and nicknamed Sandalwood, combines star-led commercial films with a long tradition of parallel and independent cinema. Several recent titles have reached audiences well beyond Karnataka. See the Kannada films that are currently most popular below.",
  },
  marathi: {
    code: "mr",
    label: "Marathi Movies",
    subtitle: "Notable Marathi cinema and regional hits",
    intro:
      "Marathi cinema, produced mainly in Maharashtra, has a long history that stretches back to some of the earliest Indian films. It is known for family dramas, social stories, comedies and historical films. Browse the most popular Marathi titles below, with cast information and where to watch.",
  },
  english: {
    code: "en",
    label: "English Movies",
    subtitle: "Popular English-language releases worldwide",
    intro:
      "English-language films include Hollywood studio releases as well as productions from the UK, Canada, Australia and independent filmmakers worldwide. Many arrive in Indian theatres in English with dubbed versions in Hindi and regional languages. This page lists the English-language films most popular right now.",
  },
};

export interface CategoryInfo {
  title: string;
  subtitle: string;
  intro: string;
}

export const CATEGORY_INFO: Record<string, CategoryInfo> = {
  bollywood: {
    title: "Bollywood Movies",
    subtitle: "Latest Hindi theatrical releases, hits, and popular picks",
    intro:
      "Bollywood is the common name for Hindi-language films made in Mumbai. This page ranks the Hindi films from India that audiences are watching most right now, refreshed every 30 minutes from TMDB. Use it to find a weekend watch, then open the film page to see the cast, trailer, rating and the services that stream it.",
  },
  "south-indian": {
    title: "South Indian Cinema",
    subtitle: "Tamil, Telugu, Malayalam, and Kannada pan-India favorites",
    intro:
      "South Indian cinema covers four major industries: Tamil, Telugu, Malayalam and Kannada. Each has its own stars, style and audience, and many films are now dubbed or subtitled for release across India. This page lists the most popular South Indian titles at the moment.",
  },
  hollywood: {
    title: "Hollywood Movies",
    subtitle: "Global blockbusters, thrillers, sci-fi, and action titles",
    intro:
      "Hollywood films are the English-language releases that open in theatres worldwide, from blockbuster franchises to prestige dramas. Below are the English-language titles that are currently the most popular. Open any film for its cast, runtime, audience rating and where to watch in India.",
  },
  ott: {
    title: "Trending in India & OTT",
    subtitle: "Top streaming and trending titles across India",
    intro:
      "This list tracks the Indian films that are most popular right now, many of them available on OTT platforms shortly after their theatrical run. Titles are ordered by current popularity on TMDB and refreshed every 30 minutes. Open a film to see which streaming services currently carry it in India.",
  },
  anime: {
    title: "Anime & Animation",
    subtitle: "Japanese animation and animated adventures",
    intro:
      "Animation covers anime from Japan as well as animated features from studios around the world. This page lists the animated films that audiences are watching most right now. Check each film page for the original language, rating and streaming availability.",
  },
};
