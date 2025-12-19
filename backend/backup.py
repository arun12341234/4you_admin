"""
Automatic Database Backup System
Performs daily backups with compression and retention management
"""

import os
import shutil
import gzip
from datetime import datetime, timedelta
from pathlib import Path
from typing import List
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class BackupManager:
    """Manages automatic database backups"""
    
    def __init__(
        self, 
        db_path: str = "isp_management.db",
        backup_dir: str = "backups",
        retention_days: int = 30,
        max_backups: int = 50
    ):
        """
        Initialize backup manager
        
        Args:
            db_path: Path to SQLite database file
            backup_dir: Directory to store backups
            retention_days: Number of days to keep backups
            max_backups: Maximum number of backups to keep
        """
        self.db_path = Path(db_path)
        self.backup_dir = Path(backup_dir)
        self.retention_days = retention_days
        self.max_backups = max_backups
        
        # Create backup directory if it doesn't exist
        self.backup_dir.mkdir(parents=True, exist_ok=True)
        
        logger.info(f"Backup Manager initialized - DB: {self.db_path}, Backup Dir: {self.backup_dir}")
    
    def create_backup(self) -> str:
        """
        Create a new database backup
        
        Returns:
            Path to the created backup file
        """
        try:
            # Check if database exists
            if not self.db_path.exists():
                logger.error(f"Database file not found: {self.db_path}")
                raise FileNotFoundError(f"Database file not found: {self.db_path}")
            
            # Generate backup filename with timestamp
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            backup_filename = f"backup_{timestamp}.db"
            backup_path = self.backup_dir / backup_filename
            
            # Copy database file
            logger.info(f"Creating backup: {backup_filename}")
            shutil.copy2(self.db_path, backup_path)
            
            # Compress the backup
            compressed_path = self.compress_backup(backup_path)
            
            # Remove uncompressed file
            backup_path.unlink()
            
            # Get file size
            file_size = compressed_path.stat().st_size / 1024  # KB
            
            logger.info(f"✅ Backup created successfully: {compressed_path.name} ({file_size:.2f} KB)")
            
            # Clean old backups
            self.cleanup_old_backups()
            
            return str(compressed_path)
            
        except Exception as e:
            logger.error(f"❌ Backup failed: {str(e)}")
            raise
    
    def compress_backup(self, backup_path: Path) -> Path:
        """
        Compress backup file using gzip
        
        Args:
            backup_path: Path to uncompressed backup file
            
        Returns:
            Path to compressed backup file
        """
        compressed_path = backup_path.with_suffix('.db.gz')
        
        with open(backup_path, 'rb') as f_in:
            with gzip.open(compressed_path, 'wb') as f_out:
                shutil.copyfileobj(f_in, f_out)
        
        return compressed_path
    
    def cleanup_old_backups(self):
        """
        Remove old backups based on retention policy
        Keeps backups within retention_days or max_backups limit
        """
        try:
            # Get all backup files
            backup_files = sorted(
                self.backup_dir.glob("backup_*.db.gz"),
                key=lambda x: x.stat().st_mtime,
                reverse=True
            )
            
            if not backup_files:
                return
            
            # Calculate cutoff date
            cutoff_date = datetime.now() - timedelta(days=self.retention_days)
            
            removed_count = 0
            
            # Remove backups older than retention_days or beyond max_backups
            for idx, backup_file in enumerate(backup_files):
                file_time = datetime.fromtimestamp(backup_file.stat().st_mtime)
                
                # Keep if within retention days and within max backups limit
                if file_time >= cutoff_date and idx < self.max_backups:
                    continue
                
                # Remove old backup
                backup_file.unlink()
                removed_count += 1
                logger.info(f"🗑️  Removed old backup: {backup_file.name}")
            
            if removed_count > 0:
                logger.info(f"Cleaned up {removed_count} old backup(s)")
            
        except Exception as e:
            logger.error(f"Error during backup cleanup: {str(e)}")
    
    def get_backup_list(self) -> List[dict]:
        """
        Get list of all available backups
        
        Returns:
            List of backup information dictionaries
        """
        backup_files = sorted(
            self.backup_dir.glob("backup_*.db.gz"),
            key=lambda x: x.stat().st_mtime,
            reverse=True
        )
        
        backups = []
        for backup_file in backup_files:
            stat = backup_file.stat()
            backups.append({
                "filename": backup_file.name,
                "path": str(backup_file),
                "size_kb": stat.st_size / 1024,
                "created_at": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                "age_days": (datetime.now() - datetime.fromtimestamp(stat.st_mtime)).days
            })
        
        return backups
    
    def restore_backup(self, backup_filename: str, target_path: str = None) -> bool:
        """
        Restore database from a backup file
        
        Args:
            backup_filename: Name of backup file to restore
            target_path: Optional custom path to restore to (defaults to original db_path)
            
        Returns:
            True if restore successful, False otherwise
        """
        try:
            backup_path = self.backup_dir / backup_filename
            
            if not backup_path.exists():
                logger.error(f"Backup file not found: {backup_filename}")
                return False
            
            # Use original db path if target not specified
            if target_path is None:
                target_path = self.db_path
            else:
                target_path = Path(target_path)
            
            # Create backup of current database before restore
            if target_path.exists():
                backup_current = target_path.with_suffix('.db.bak')
                shutil.copy2(target_path, backup_current)
                logger.info(f"Current database backed up to: {backup_current}")
            
            # Decompress backup
            temp_db = self.backup_dir / "temp_restore.db"
            
            with gzip.open(backup_path, 'rb') as f_in:
                with open(temp_db, 'wb') as f_out:
                    shutil.copyfileobj(f_in, f_out)
            
            # Move to target location
            shutil.move(str(temp_db), str(target_path))
            
            logger.info(f"✅ Database restored from: {backup_filename}")
            return True
            
        except Exception as e:
            logger.error(f"❌ Restore failed: {str(e)}")
            return False
    
    def get_backup_stats(self) -> dict:
        """
        Get backup statistics
        
        Returns:
            Dictionary with backup statistics
        """
        backups = self.get_backup_list()
        
        total_size = sum(b['size_kb'] for b in backups)
        
        return {
            "total_backups": len(backups),
            "total_size_mb": total_size / 1024,
            "oldest_backup": backups[-1]['created_at'] if backups else None,
            "newest_backup": backups[0]['created_at'] if backups else None,
            "retention_days": self.retention_days,
            "max_backups": self.max_backups,
            "backup_directory": str(self.backup_dir)
        }


# Global backup manager instance
backup_manager = None


def get_backup_manager() -> BackupManager:
    """Get or create backup manager instance"""
    global backup_manager
    if backup_manager is None:
        backup_manager = BackupManager(
            db_path=os.getenv("DATABASE_URL", "sqlite:///./isp_management.db").replace("sqlite:///./", ""),
            backup_dir=os.getenv("BACKUP_DIR", "backups"),
            retention_days=int(os.getenv("BACKUP_RETENTION_DAYS", "30")),
            max_backups=int(os.getenv("MAX_BACKUPS", "50"))
        )
    return backup_manager


def perform_backup():
    """Perform backup - called by scheduler"""
    try:
        manager = get_backup_manager()
        manager.create_backup()
    except Exception as e:
        logger.error(f"Scheduled backup failed: {str(e)}")