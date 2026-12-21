import { createProfileRepository } from './profileRepository.js';
import { createCategoryRepository } from './categoryRepository.js';
import { createTopicRepository } from './topicRepository.js';
import { createTaskRepository } from './taskRepository.js';
import { createGoalRepository } from './goalRepository.js';
import { createMigrationRepository } from './migrationRepository.js';

export function createRepository(client) {
  const repo = {
    profiles: createProfileRepository(client),
    categories: createCategoryRepository(client),
    topics: createTopicRepository(client),
    tasks: createTaskRepository(client),
    goals: createGoalRepository(client),
    migration: createMigrationRepository(client),
  };
  repo.fetchAll = async (userId) => {
    const [profile, categories, topics, tasks, goals, migrationRecord] = await Promise.all([
      repo.profiles.fetch(userId),
      repo.categories.fetch(userId),
      repo.topics.fetch(userId),
      repo.tasks.fetch(userId),
      repo.goals.fetch(userId),
      repo.migration.fetchRecord(userId),
    ]);
    return { ...profile, categories, topics, tasks, goals, migrationRecord };
  };
  return repo;
}
