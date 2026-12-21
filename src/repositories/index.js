import { createProfileRepository } from './profileRepository.js';
import { createCategoryRepository } from './categoryRepository.js';
import { createTopicRepository } from './topicRepository.js';
import { createTaskRepository } from './taskRepository.js';
import { createGoalRepository } from './goalRepository.js';
import { createMigrationRepository } from './migrationRepository.js';
import { createNotificationRepository } from './notificationRepository.js';
import { createPreferencesRepository } from './preferencesRepository.js';

export function createRepository(client) {
  const repo = {
    profiles: createProfileRepository(client),
    categories: createCategoryRepository(client),
    topics: createTopicRepository(client),
    tasks: createTaskRepository(client),
    goals: createGoalRepository(client),
    migration: createMigrationRepository(client),
    notifications: createNotificationRepository(client),
    userPreferences: createPreferencesRepository(client),
  };
  repo.fetchAll = async (userId) => {
    const [
      profile,
      categories,
      topics,
      tasks,
      goals,
      migrationRecord,
      notifications,
      userPrefs,
    ] = await Promise.all([
      repo.profiles.fetch(userId),
      repo.categories.fetch(userId),
      repo.topics.fetch(userId),
      repo.tasks.fetch(userId),
      repo.goals.fetch(userId),
      repo.migration.fetchRecord(userId),
      repo.notifications.fetch(userId),
      repo.userPreferences.fetch(userId),
    ]);
    return {
      ...profile,
      categories,
      topics,
      tasks,
      goals,
      migrationRecord,
      notifications,
      dashboardConfig: userPrefs.dashboardConfig,
      notificationPrefs: userPrefs.notificationPrefs,
    };
  };
  return repo;
}
