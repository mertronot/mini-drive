import { prisma } from './prisma';

export type Role = 'viewer' | 'editor';

/**
 * Checks if a user has access to a folder with at least the given role.
 * Considers ownership and inherited shares from ancestor folders.
 */
export async function getFolderPermission(
  userId: string,
  userEmail: string,
  folderId: string
): Promise<{ allowed: boolean; role?: Role; isOwner: boolean }> {
  let currentId: string | null = folderId;

  // Walk up the folder tree to check ownership or shared permissions
  while (currentId) {
    const folder: {
      id: string;
      userId: string;
      parentId: string | null;
      isDeleted: boolean;
      shares: { role: string }[];
    } | null = await prisma.folder.findUnique({
      where: { id: currentId },
      include: {
        shares: {
          where: {
            OR: [
              { targetUserId: userId },
              { targetEmail: userEmail }
            ]
          }
        }
      }
    });

    if (!folder || folder.isDeleted) {
      return { allowed: false, isOwner: false };
    }

    // If user is direct owner of this folder
    if (folder.userId === userId) {
      return { allowed: true, role: 'editor', isOwner: true };
    }

    // Check if shared directly to user
    if (folder.shares.length > 0) {
      const share = folder.shares[0];
      return {
        allowed: true,
        role: share.role as Role,
        isOwner: false,
      };
    }

    currentId = folder.parentId;
  }

  return { allowed: false, isOwner: false };
}

/**
 * Checks if a user has access to a file with at least the given role.
 * Considers file ownership, direct file shares, and inherited folder shares.
 */
export async function getFilePermission(
  userId: string,
  userEmail: string,
  fileId: string
): Promise<{ allowed: boolean; role?: Role; isOwner: boolean; file?: any }> {
  const file = await prisma.file.findUnique({
    where: { id: fileId },
    include: {
      shares: {
        where: {
          OR: [
            { targetUserId: userId },
            { targetEmail: userEmail }
          ]
        }
      }
    }
  });

  if (!file || file.isDeleted) {
    return { allowed: false, isOwner: false };
  }

  // If user is owner
  if (file.userId === userId) {
    return { allowed: true, role: 'editor', isOwner: true, file };
  }

  // If file is directly shared
  if (file.shares.length > 0) {
    const share = file.shares[0];
    return { allowed: true, role: share.role as Role, isOwner: false, file };
  }

  // If file is in a folder, check inherited folder permissions
  if (file.folderId) {
    const folderPerm = await getFolderPermission(userId, userEmail, file.folderId);
    if (folderPerm.allowed) {
      return { allowed: true, role: folderPerm.role, isOwner: false, file };
    }
  }

  return { allowed: false, isOwner: false, file };
}
