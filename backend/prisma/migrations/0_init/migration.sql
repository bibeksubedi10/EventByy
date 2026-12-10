CREATE TABLE `users` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `password` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(191) NULL,
  `avatar` VARCHAR(191) NULL,
  `role` ENUM('ADMIN','ORGANIZER','ATTENDEE') NOT NULL DEFAULT 'ATTENDEE',
  `isVerified` BOOLEAN NOT NULL DEFAULT false,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `users_email_key`(`email`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `categories` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(191) NOT NULL,
  `description` VARCHAR(191) NULL,
  `icon` VARCHAR(191) NULL,
  `color` VARCHAR(191) NULL,
  UNIQUE INDEX `categories_name_key`(`name`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `events` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `organizerId` INTEGER NOT NULL,
  `categoryId` INTEGER NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `description` TEXT NOT NULL,
  `venue` VARCHAR(191) NOT NULL,
  `date` DATETIME(3) NOT NULL,
  `time` VARCHAR(191) NOT NULL,
  `banner` VARCHAR(191) NULL,
  `gallery` LONGTEXT NULL,
  `ticketPrice` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `seatLimit` INTEGER NOT NULL,
  `availableSeats` INTEGER NOT NULL,
  `status` ENUM('PENDING','UPCOMING','ONGOING','COMPLETED','REJECTED','SOLD_OUT') NOT NULL DEFAULT 'PENDING',
  `featured` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `events_slug_key`(`slug`),
  INDEX `events_organizerId_idx`(`organizerId`),
  INDEX `events_categoryId_idx`(`categoryId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `events_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `events_organizerId_fkey` FOREIGN KEY (`organizerId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `bookings` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `bookingId` VARCHAR(191) NOT NULL,
  `eventId` INTEGER NOT NULL,
  `userId` INTEGER NOT NULL,
  `quantity` INTEGER NOT NULL,
  `totalAmount` DECIMAL(10,2) NOT NULL,
  `status` ENUM('PENDING','CONFIRMED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  `paymentMethod` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `bookings_bookingId_key`(`bookingId`),
  INDEX `bookings_eventId_idx`(`eventId`),
  INDEX `bookings_userId_idx`(`userId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `bookings_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `bookings_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `tickets` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `bookingId` INTEGER NOT NULL,
  `ticketUid` VARCHAR(191) NOT NULL,
  `qrCodePath` VARCHAR(191) NULL,
  `isUsed` BOOLEAN NOT NULL DEFAULT false,
  `validatedAt` DATETIME(3) NULL,
  UNIQUE INDEX `tickets_ticketUid_key`(`ticketUid`),
  INDEX `tickets_bookingId_fkey`(`bookingId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `tickets_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `bookings`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `notifications` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `userId` INTEGER NOT NULL,
  `message` VARCHAR(191) NOT NULL,
  `type` VARCHAR(191) NOT NULL DEFAULT 'info',
  `isRead` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `notifications_userId_idx`(`userId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `notifications_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `reviews` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `eventId` INTEGER NOT NULL,
  `userId` INTEGER NOT NULL,
  `rating` INTEGER NOT NULL,
  `comment` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `reviews_eventId_idx`(`eventId`),
  INDEX `reviews_userId_fkey`(`userId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `reviews_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `reviews_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `wishlist` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `userId` INTEGER NOT NULL,
  `eventId` INTEGER NOT NULL,
  UNIQUE INDEX `wishlist_userId_eventId_key`(`userId`, `eventId`),
  INDEX `wishlist_eventId_fkey`(`eventId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `wishlist_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `wishlist_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
