export type ProjectDirection = -1 | 1;

export type PortfolioProject = {
  id: string;
  title: string;
  image: string;
};

export const portfolioProjects = Array.from({ length: 17 }, (_, index) => {
  const number = String(index + 1).padStart(2, "0");

  return {
    id: `project-${number}`,
    title: `Project ${number}`,
    image: `/projects/project-${number}.jpg`,
  };
});

export function getProjectIndex(
  currentIndex: number,
  direction: ProjectDirection,
  itemCount = portfolioProjects.length,
) {
  if (!Number.isInteger(itemCount) || itemCount < 1) {
    throw new RangeError("itemCount must be a positive integer");
  }

  return ((currentIndex + direction) % itemCount + itemCount) % itemCount;
}

export function getProjectForShard(
  projects: readonly PortfolioProject[],
  shardIndex: number,
) {
  if (projects.length === 0) {
    throw new RangeError("projects must contain at least one item");
  }

  return projects[shardIndex % projects.length];
}
