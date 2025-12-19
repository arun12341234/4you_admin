import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { 
    LogIn, User, Lock, Wifi, XCircle, CheckCircle, 
    Users, DollarSign, Clock, CreditCard, Search, Plus, 
    Edit2, Trash2, ChevronLeft, ChevronRight, Filter, 
    FileText, X, Save, BarChart3, LogOut, KeyRound, Eye, EyeOff
} from 'lucide-react';

// ==================== API CONFIGURATION ====================

const api = axios.create({
    baseURL: 'http://localhost:8000/api',
    headers: {
        'Content-Type': 'application/json',
    }
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            window.location.reload();
        }
        return Promise.reject(error);
    }
);

// ==================== UTILITY FUNCTIONS ====================

const formatINR = (amount) => {
    const numericAmount = typeof amount === 'number' ? amount : 0;
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(numericAmount);
};

const getDueDate = (daysOffset) => {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return d.toISOString().split('T')[0];
};

// ==================== COMPONENT: UserAvatar ====================

const UserAvatar = React.memo(({ name, photo, onClick }) => {
    const initial = name ? name.charAt(0).toUpperCase() : '?';
    const hash = initial.charCodeAt(0) % 5;
    const colors = [
        'bg-blue-200 text-blue-800',
        'bg-green-200 text-green-800',
        'bg-purple-200 text-purple-800',
        'bg-pink-200 text-pink-800',
        'bg-yellow-200 text-yellow-800',
    ];
    const colorClass = colors[hash];

    if (photo) {
        return (
            <button 
                onClick={onClick} 
                title={`View avatar for ${name}`}
                className="h-10 w-10 rounded-full flex items-center justify-center shadow-inner flex-shrink-0 cursor-pointer transform hover:scale-110 transition-transform duration-200 overflow-hidden"
            >
                <img 
                    src={photo} 
                    alt={name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.parentElement.innerHTML = `<span class="font-bold text-lg ${colorClass} w-full h-full flex items-center justify-center">${initial}</span>`;
                    }}
                />
            </button>
        );
    }

    return (
        <button 
            onClick={onClick} 
            title={`View avatar for ${name}`}
            className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-lg shadow-inner ${colorClass} flex-shrink-0 cursor-pointer transform hover:scale-110 transition-transform duration-200`}
        >
            {initial}
        </button>
    );
});

// ==================== COMPONENT: Card ====================

const Card = React.memo(({ title, value, icon: Icon, colorClass }) => (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 transform hover:scale-[1.02] transition duration-300 ease-in-out">
        <div className="flex items-center space-x-4">
            <div className={`p-3 rounded-full ${colorClass} bg-opacity-70 text-gray-800`}>
                <Icon className="w-6 h-6" />
            </div>
            <div>
                <p className="text-sm font-medium text-gray-500">{title}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
            </div>
        </div>
    </div>
));

// ==================== COMPONENT: Badge ====================

const Badge = React.memo(({ type, children }) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap";
    let typeClasses = '';

    switch (type) {
        case 'success':
            typeClasses = 'bg-green-100 text-green-800';
            break;
        case 'warning':
            typeClasses = 'bg-yellow-100 text-yellow-800';
            break;
        case 'error':
            typeClasses = 'bg-red-100 text-red-800';
            break;
        case 'info':
            typeClasses = 'bg-blue-100 text-blue-800';
            break;
        default:
            typeClasses = 'bg-gray-100 text-gray-800';
    }

    return (
        <span className={`${baseClasses} ${typeClasses}`}>
            {children}
        </span>
    );
});

// ==================== COMPONENT: Input ====================

const Input = React.memo(({ label, name, value, onChange, required = false, type = 'text', pattern, placeholder, min, ...props }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-gray-700">
            {label}{required && <span className="text-red-500">*</span>}
        </label>
        <input
            type={type}
            id={name}
            name={name}
            value={value}
            onChange={onChange}
            required={required}
            pattern={pattern}
            placeholder={placeholder}
            min={min}
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            {...props}
        />
    </div>
));

// ==================== COMPONENT: Modal ====================

const Modal = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={onClose}></div>
                <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all w-full sm:max-w-lg sm:my-8 sm:align-middle">
                    <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                                {title}
                            </h3>
                            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="mt-4">
                            {children}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// ==================== COMPONENT: PhotoUpload ====================

const PhotoUpload = React.memo(({ value, onChange, name }) => {
    const [uploading, setUploading] = useState(false);
    const [preview, setPreview] = useState(value || null);
    const [error, setError] = useState('');
    const fileInputRef = useRef(null);

    useEffect(() => {
        setPreview(value || null);
    }, [value]);

    const handleFileSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            setError('Invalid file type. Please upload JPG, PNG, GIF, or WEBP');
            return;
        }

        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) {
            setError('File size exceeds 5MB limit');
            return;
        }

        setError('');
        setUploading(true);

        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await api.post('/upload/photo', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                }
            });

            const photoUrl = `http://localhost:8000${response.data.photo_url}`;
            setPreview(photoUrl);
            onChange({ target: { name, value: photoUrl } });

        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to upload photo');
            console.error('Upload error:', err);
        } finally {
            setUploading(false);
        }
    };

    const handleRemove = async () => {
        if (!preview) return;

        try {
            if (preview.includes('/uploads/')) {
                await api.delete('/upload/photo', {
                    params: { photo_url: preview.replace('http://localhost:8000', '') }
                });
            }

            setPreview(null);
            onChange({ target: { name, value: '' } });
            
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        } catch (err) {
            console.error('Delete error:', err);
            setPreview(null);
            onChange({ target: { name, value: '' } });
        }
    };

    return (
        <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
                User Photo
            </label>

            <div className="flex items-center space-x-4">
                {preview ? (
                    <div className="relative">
                        <img
                            src={preview}
                            alt="User photo"
                            className="w-24 h-24 rounded-full object-cover border-2 border-gray-200 shadow-sm"
                            onError={(e) => {
                                e.target.src = 'https://via.placeholder.com/150?text=No+Image';
                            }}
                        />
                        <button
                            type="button"
                            onClick={handleRemove}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors shadow-lg"
                            title="Remove photo"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                ) : (
                    <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center border-2 border-dashed border-gray-300">
                        <User className="w-10 h-10 text-gray-400" />
                    </div>
                )}

                <div className="flex-1">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                        onChange={handleFileSelect}
                        className="hidden"
                        id="photo-upload"
                    />
                    <label
                        htmlFor="photo-upload"
                        className={`inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 cursor-pointer transition-colors ${
                            uploading ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                    >
                        {uploading ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-gray-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Uploading...
                            </>
                        ) : (
                            <>
                                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                </svg>
                                {preview ? 'Change Photo' : 'Upload Photo'}
                            </>
                        )}
                    </label>
                    <p className="mt-1 text-xs text-gray-500">
                        JPG, PNG, GIF, WEBP (Max 5MB)
                    </p>
                </div>
            </div>

            {error && (
                <div className="flex items-center space-x-2 text-sm text-red-600 bg-red-50 p-2 rounded">
                    <XCircle className="w-4 h-4" />
                    <span>{error}</span>
                </div>
            )}

            <input type="hidden" name={name} value={preview || ''} />
        </div>
    );
});

// ==================== COMPONENT: DocumentUpload ====================

const DocumentUpload = React.memo(({ value, onChange, name }) => {
    const [uploading, setUploading] = useState(false);
    const [documents, setDocuments] = useState(value || []);
    const [error, setError] = useState('');
    const fileInputRef = useRef(null);

    useEffect(() => {
        setDocuments(value || []);
    }, [value]);

    const handleFilesSelect = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        if (files.length > 10) {
            setError('Maximum 10 files allowed per upload');
            return;
        }

        const allowedTypes = [
            'application/pdf',
            'image/jpeg', 'image/jpg', 'image/png',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];

        for (const file of files) {
            if (!allowedTypes.includes(file.type)) {
                setError(`Invalid file type: ${file.name}. Allowed: PDF, JPG, PNG, DOC, DOCX`);
                return;
            }

            const maxSize = 10 * 1024 * 1024;
            if (file.size > maxSize) {
                setError(`File ${file.name} exceeds 10MB limit`);
                return;
            }
        }

        setError('');
        setUploading(true);

        try {
            const formData = new FormData();
            files.forEach(file => {
                formData.append('files', file);
            });

            const types = files.map(() => 'General Document').join(',');
            formData.append('document_types', types);

            const response = await api.post('/upload/documents', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                }
            });

            const newDocuments = response.data.documents.map(doc => ({
                ...doc,
                url: `http://localhost:8000${doc.url}`
            }));

            const updatedDocuments = [...documents, ...newDocuments];
            setDocuments(updatedDocuments);
            onChange({ target: { name, value: updatedDocuments } });

            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }

        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to upload documents');
            console.error('Upload error:', err);
        } finally {
            setUploading(false);
        }
    };

    const handleRemoveDocument = async (docId, docUrl) => {
        try {
            if (docUrl.includes('/uploads/')) {
                await api.delete(`/upload/document/${docId}`, {
                    params: { document_url: docUrl.replace('http://localhost:8000', '') }
                });
            }

            const updatedDocuments = documents.filter(doc => doc.id !== docId);
            setDocuments(updatedDocuments);
            onChange({ target: { name, value: updatedDocuments } });

        } catch (err) {
            console.error('Delete error:', err);
            const updatedDocuments = documents.filter(doc => doc.id !== docId);
            setDocuments(updatedDocuments);
            onChange({ target: { name, value: updatedDocuments } });
        }
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const getFileIcon = (fileType) => {
        if (fileType.includes('pdf')) return '📄';
        if (fileType.includes('image')) return '🖼️';
        if (fileType.includes('word') || fileType.includes('document')) return '📝';
        return '📎';
    };

    return (
        <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
                Documents (Aadhaar, Contract, ID Proof, etc.)
            </label>

            <div className="flex items-center space-x-3">
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    multiple
                    onChange={handleFilesSelect}
                    className="hidden"
                    id="documents-upload"
                />
                <label
                    htmlFor="documents-upload"
                    className={`inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 cursor-pointer transition-colors ${
                        uploading ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                >
                    {uploading ? (
                        <>
                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-gray-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Uploading...
                        </>
                    ) : (
                        <>
                            <FileText className="w-4 h-4 mr-2" />
                            Upload Documents
                        </>
                    )}
                </label>
                <span className="text-xs text-gray-500">
                    Max 10 files • PDF, JPG, PNG, DOC, DOCX • 10MB each
                </span>
            </div>

            {error && (
                <div className="flex items-center space-x-2 text-sm text-red-600 bg-red-50 p-2 rounded">
                    <XCircle className="w-4 h-4" />
                    <span>{error}</span>
                </div>
            )}

            {documents.length > 0 && (
                <div className="mt-3 space-y-2">
                    <p className="text-sm font-medium text-gray-700">
                        Uploaded Documents ({documents.length})
                    </p>
                    <div className="space-y-2">
                        {documents.map((doc) => (
                            <div
                                key={doc.id}
                                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
                            >
                                <div className="flex items-center space-x-3 flex-1 min-w-0">
                                    <span className="text-2xl flex-shrink-0">
                                        {getFileIcon(doc.file_type)}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-900 truncate">
                                            {doc.name}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {doc.type} • {formatFileSize(doc.size)}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-2 flex-shrink-0">
                                    <a
                                        href={doc.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="p-1 text-indigo-600 hover:text-indigo-800 transition-colors"
                                        title="View document"
                                    >
                                        <Eye className="w-4 h-4" />
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveDocument(doc.id, doc.url)}
                                        className="p-1 text-red-600 hover:text-red-800 transition-colors"
                                        title="Remove document"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <input type="hidden" name={name} value={JSON.stringify(documents)} />
        </div>
    );
});

// ==================== COMPONENT: ChangePasswordModal ====================

const ChangePasswordModal = ({ isOpen, onClose, adminEmail }) => {
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (newPassword.length < 6) {
            setError('New password must be at least 6 characters long.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('New password and confirmation do not match.');
            return;
        }

        setIsSubmitting(true);
        try {
            await api.post('/auth/change-password', {
                old_password: oldPassword,
                new_password: newPassword
            });
            setSuccess('Password updated successfully!');
            setTimeout(() => {
                handleClose();
            }, 1500);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to update password');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setError('');
        setSuccess('');
        onClose();
    };

    return (
        <Modal 
            isOpen={isOpen} 
            onClose={handleClose} 
            title="Change Admin Portal Password"
        >
            <p className="text-sm text-gray-500 mb-4">
                Updating password for administrator: <span className="font-semibold text-indigo-600">{adminEmail}</span>
            </p>
            
            {error && (
                <div className="p-3 mb-4 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm flex items-start">
                    <XCircle className="w-5 h-5 mt-0.5 mr-2 flex-shrink-0" />
                    <p>{error}</p>
                </div>
            )}

            {success && (
                <div className="p-3 mb-4 bg-green-100 border border-green-400 text-green-700 rounded-lg text-sm flex items-start">
                    <CheckCircle className="w-5 h-5 mt-0.5 mr-2 flex-shrink-0" />
                    <p>{success}</p>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                    <Input 
                        label="Existing Password" 
                        name="oldPassword" 
                        value={oldPassword} 
                        onChange={(e) => setOldPassword(e.target.value)} 
                        required 
                        type={showPassword ? 'text' : 'password'}
                    />
                    <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 bottom-2 text-gray-500 hover:text-indigo-600"
                        title={showPassword ? 'Hide Password' : 'Show Password'}
                    >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                </div>

                <div className="relative">
                    <Input 
                        label="New Password (min 6 chars)" 
                        name="newPassword" 
                        value={newPassword} 
                        onChange={(e) => setNewPassword(e.target.value)} 
                        required 
                        type={showPassword ? 'text' : 'password'}
                    />
                </div>

                <div className="relative">
                    <Input 
                        label="Confirm New Password" 
                        name="confirmPassword" 
                        value={confirmPassword} 
                        onChange={(e) => setConfirmPassword(e.target.value)} 
                        required 
                        type={showPassword ? 'text' : 'password'}
                    />
                </div>
                
                <div className="flex justify-end pt-4 border-t border-gray-100">
                    <button 
                        type="submit"
                        disabled={isSubmitting}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all font-medium flex items-center disabled:opacity-50"
                    >
                        <Save className="w-4 h-4 mr-2" /> {isSubmitting ? 'Updating...' : 'Update Password'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

// ==================== COMPONENT: AvatarModal ====================

const AvatarModal = ({ isOpen, onClose, user }) => {
    if (!isOpen || !user || !user.name || !user.phone) return null;
    
    const { name, phone, photo } = user;
    
    const initial = name.charAt(0).toUpperCase();
    const hash = initial.charCodeAt(0) % 5;
    const colors = [
        'bg-blue-200 text-blue-800', 'bg-green-200 text-green-800', 
        'bg-purple-200 text-purple-800', 'bg-pink-200 text-pink-800', 
        'bg-yellow-200 text-yellow-800',
    ];
    const colorClass = colors[hash];

    const whatsappLink = `https://wa.me/${phone}`;
    const callLink = `tel:${phone}`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 backdrop-blur-sm" onClick={onClose}>
            <div 
                className="bg-white p-6 rounded-xl shadow-2xl relative border-4 border-white transition-all transform duration-300 scale-100 hover:scale-[1.02] w-full max-w-sm" 
                onClick={(e) => e.stopPropagation()}
            >
                <button onClick={onClose} className="absolute top-2 right-2 text-white bg-red-500 hover:bg-red-600 rounded-full p-1 transition-colors z-10">
                    <X className="w-6 h-6" />
                </button>
                <div className="text-center">
                    {photo ? (
                        <div className="h-48 w-48 mx-auto rounded-full shadow-xl border-4 border-white ring-8 ring-indigo-400/50 overflow-hidden">
                            <img 
                                src={photo} 
                                alt={name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                    e.target.style.display = 'none';
                                    e.target.parentElement.innerHTML = `<div class="h-full w-full flex items-center justify-center font-extrabold text-7xl ${colorClass}">${initial}</div>`;
                                }}
                            />
                        </div>
                    ) : (
                        <div className={`h-48 w-48 mx-auto rounded-full flex items-center justify-center font-extrabold text-7xl shadow-xl border-4 border-white ring-8 ring-indigo-400/50 ${colorClass}`}>
                            {initial}
                        </div>
                    )}
                    
                    <h3 className="text-2xl font-bold text-gray-900 mt-4">{name}</h3>
                    <p className="text-lg font-medium text-gray-700 mt-1">{phone}</p>
                    <p className="text-sm text-gray-500 mt-1">Grahak Avatar Enlarged View (Now 30% larger!)</p>
                </div>
                
                <div className="mt-6 pt-4 border-t border-gray-100 flex flex-col sm:flex-row justify-center space-y-3 sm:space-y-0 sm:space-x-4">
                    <a 
                        href={whatsappLink} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center justify-center px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors shadow-lg shadow-green-500/50 font-bold text-sm"
                        title={`Open WhatsApp chat with ${name}`}
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 mr-2"><path d="M12.047 2c-5.462 0-9.916 4.455-9.916 9.917 0 1.74.452 3.424 1.314 4.887l-1.42 5.177 5.34-1.385c1.423.774 3.03 1.18 4.682 1.18 5.46 0 9.915-4.454 9.915-9.916 0-5.462-4.455-9.916-9.915-9.916zm3.488 13.754s-.308-.152-.423-.198c-.115-.045-.25-.068-.385.114-.135.18-.52.565-.635.68-.115.114-.23.114-.423.057-.872-.468-1.43-1.036-2.186-1.785-.595-.594-1.06-1.32-1.41-1.956-.045-.114-.006-.18.09-.284.077-.076.17-.18.257-.285.086-.114.115-.198.173-.32-.006-.017-.035-.045-.064-.068-.046-.045-.104-.085-.16-.12-.347-.197-.732-.284-1.117-.284-.114 0-.25.01-.385.01-.135 0-.347.057-.52.25-.174.198-.665.65-.665 1.59 0 .825.68 1.84 1.12 2.38.44.54 1.25 1.66 2.67 2.196 1.418.536 2.378.85 3.197.85.24 0 .422-.057.565-.114.144-.056.424-.198.48-.32.057-.113.057-.216.035-.395 0-.005 0-.005-.005-.005z"/></svg>
                        WhatsApp
                    </a>
                    <a 
                        href={callLink} 
                        className="flex items-center justify-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/50 font-bold text-sm"
                        title={`Call ${name} on ${phone}`}
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 mr-2"><path d="M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.32.57 3.55.57.55 0 1 .45 1 1v3.5c0 .55-.45 1-1 1C10.74 21 3 13.26 3 3.5c0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.23.2 2.43.57 3.55.12.35.03.75-.24 1.02l-2.2 2.2z"/></svg>
                        Call Now
                    </a>
                </div>
            </div>
        </div>
    );
};

// Continue in next message due to length...
// ... Previous code continues ...

// ==================== COMPONENT: UserFormModal ====================

const UserFormModal = ({ isOpen, onClose, user, onSave }) => {
    const [formData, setFormData] = useState({
        name: user?.name || '',
        phone: user?.phone || '',
        email: user?.email || '',
        user_password: user?.user_password || '',
        address: user?.address || '',
        photo: user?.photo || '',
        documents: user?.documents || [],
        document_url: user?.document_url || '',
        status: user?.status || 'Active',
        cs_id: user?.cs_id || '', 
    });
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (user) {
            setFormData({
                name: user.name || '',
                phone: user.phone || '',
                email: user.email || '',
                user_password: user.user_password || '',
                address: user.address || '',
                photo: user.photo || '',
                documents: user.documents || [],
                document_url: user.document_url || '',
                status: user.status || 'Active',
                cs_id: user.cs_id || '', 
            });
        }
    }, [user]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await onSave(formData);
        } finally {
            setIsSubmitting(false);
        }
    };

    const isEditMode = !!user;

    return (
        <Modal 
            isOpen={isOpen} 
            onClose={onClose} 
            title={isEditMode ? `Edit User: ${user.name}` : 'Create New Broadband Connection'}
        >
            <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                <Input label="Full Name" name="name" value={formData.name} onChange={handleChange} required />
                
                <PhotoUpload 
                    name="photo"
                    value={formData.photo}
                    onChange={handleChange}
                />
                
                <div className="relative">
                    <Input 
                        label="User Portal Password" 
                        name="user_password" 
                        value={formData.user_password} 
                        onChange={handleChange} 
                        required 
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Set user's access password"
                    />
                    <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-7 text-gray-500 hover:text-indigo-600"
                        title={showPassword ? 'Hide Password' : 'Show Password'}
                    >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                </div>

                <Input label="Mobile Number" name="phone" value={formData.phone} onChange={handleChange} required type="tel" pattern="[0-9]{10}" placeholder="10-digit number" />
                <Input label="Email Address" name="email" value={formData.email} onChange={handleChange} required type="email" placeholder="user@example.com" />
                
                <Input 
                    label="Customer Service ID (CS ID)" 
                    name="cs_id" 
                    value={formData.cs_id} 
                    onChange={handleChange} 
                    required 
                    placeholder="Unique CS Identifier (e.g., CS_101)" 
                />
                
                <Input label="Installation Address" name="address" value={formData.address} onChange={handleChange} required />
                
                <DocumentUpload 
                    name="documents"
                    value={formData.documents}
                    onChange={handleChange}
                />
                
                <div className="col-span-1">
                    <label className="block text-sm font-medium text-gray-700">Account Status</label>
                    <select
                        name="status"
                        value={formData.status}
                        onChange={handleChange}
                        className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                    >
                        <option value="Active">Active</option>
                        <option value="Suspended">Suspended</option>
                        <option value="Churned">Churned</option>
                    </select>
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-100 sticky bottom-0 bg-white">
                    <button 
                        type="submit"
                        disabled={isSubmitting}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all font-medium disabled:opacity-50"
                    >
                        {isSubmitting ? 'Saving...' : (isEditMode ? 'Save Changes' : 'Create User')}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

// ==================== COMPONENT: BillingAdjustmentModal ====================

const BillingAdjustmentModal = ({ isVisible, onClose, user, plans, onUpdate }) => {
    const [selectedPlanId, setSelectedPlanId] = useState(user?.broadband_plan_id || plans[0]?.id);
    const [paymentStatus, setPaymentStatus] = useState(user?.payment_status || 'Pending');
    const [oldPendingAmount, setOldPendingAmount] = useState(user?.old_pending_amount || 0); 
    const [isSubmitting, setIsSubmitting] = useState(false);

    const initialDueDate = user?.payment_due_date === 'Paid' || !user?.payment_due_date
        ? new Date().toISOString().split('T')[0] 
        : user.payment_due_date;
    const [dueDate, setDueDate] = useState(initialDueDate);

    useEffect(() => {
        if (user) {
            setSelectedPlanId(user.broadband_plan_id || plans[0]?.id);
            setPaymentStatus(user.payment_status || 'Pending');
            setOldPendingAmount(user.old_pending_amount || 0);
            const newDueDate = user.payment_due_date === 'Paid' || !user.payment_due_date
                ? new Date().toISOString().split('T')[0] 
                : user.payment_due_date;
            setDueDate(newDueDate);
        }
    }, [user, plans]);

    if (!user) return null;

    const currentPlan = plans.find(p => p.id === user.broadband_plan_id);
    const selectedPlan = plans.find(p => p.id === selectedPlanId);

    const currentMonthlyCharge = currentPlan ? currentPlan.price : 0;
    const currentTotalDue = currentMonthlyCharge + (user.old_pending_amount || 0);
    const parsedOldPendingAmount = parseInt(oldPendingAmount, 10) || 0;
    const newTotalDue = (selectedPlan?.price || 0) + parsedOldPendingAmount;

    const isOverdue = user.payment_status === 'Pending' && user.payment_due_date && user.payment_due_date < new Date().toISOString().split('T')[0];

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await onUpdate(
                user.id, 
                selectedPlanId, 
                paymentStatus, 
                parsedOldPendingAmount,
                dueDate 
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal 
            isOpen={isVisible} 
            onClose={onClose} 
            title={`Billing & Plan Configuration for ${user.name}`}
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="p-3 bg-indigo-50 rounded-lg border-2 border-indigo-200">
                    <p className="text-sm font-semibold text-indigo-700">Current Financial Snapshot</p>
                    <p className="text-xs text-gray-600 mt-1">
                        Monthly Plan: <span className="font-bold">{formatINR(currentMonthlyCharge)}</span> + Old Pending: <span className="font-bold text-red-600">{formatINR(user.old_pending_amount)}</span>
                    </p>
                    <p className="text-lg font-bold text-indigo-600 mt-2">
                        Current Total Due: {formatINR(currentTotalDue)}
                    </p>
                    <p className="text-sm text-gray-600 mt-2">
                        Due Date: <span className={`font-bold ${isOverdue ? 'text-red-700' : 'text-gray-700'}`}>{user.payment_due_date}</span>
                    </p>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700">Select New Broadband Plan</label>
                    <select
                        value={selectedPlanId}
                        onChange={(e) => setSelectedPlanId(e.target.value)}
                        className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                    >
                        {plans.map(plan => (
                            <option key={plan.id} value={plan.id}>
                                {plan.name} - {formatINR(plan.price)}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-bold text-red-600">
                        <DollarSign className="inline w-4 h-4 mr-1"/> Old Pending Amount Adjustment (Non-Plan Dues)
                    </label>
                    <input
                        type="number"
                        min="0"
                        value={oldPendingAmount}
                        onChange={(e) => setOldPendingAmount(e.target.value)}
                        placeholder="Enter amount other than plan charge"
                        className="mt-1 block w-full border border-red-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm bg-red-50"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                        This amount (e.g., equipment cost, setup fee) is carried forward.
                    </p>
                </div>
                
                <div>
                    <label className="block text-sm font-bold text-indigo-600">
                        <Clock className="inline w-4 h-4 mr-1"/> Custom Payment Due Date (Only used if Payment Status is 'Pending')
                    </label>
                    <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        required={paymentStatus === 'Pending'} 
                        className="mt-1 block w-full border border-indigo-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-indigo-50"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                        Set the date by which the payment is expected.
                    </p>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700">Update Payment/Verification Status</label>
                    <select
                        value={paymentStatus}
                        onChange={(e) => setPaymentStatus(e.target.value)}
                        className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                    >
                        <option value="Pending">Pending</option>
                        <option value="Verified">Verified (Payment Confirmed)</option>
                    </select>
                    {paymentStatus === 'Verified' && (
                        <p className="mt-2 text-xs text-green-600 font-medium flex items-center">
                            <CheckCircle className="w-4 h-4 mr-1" />
                            <span>Payment will be marked as verified and due date set to "Paid"</span>
                        </p>
                    )}
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                    <span className="text-sm font-semibold text-gray-600">
                        New Total Due: <span className="text-indigo-700 font-extrabold">{formatINR(newTotalDue)}</span>
                    </span>
                    <button 
                        type="submit"
                        disabled={isSubmitting}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all font-medium flex items-center disabled:opacity-50"
                    >
                        <CreditCard className="w-4 h-4 mr-2" /> {isSubmitting ? 'Saving...' : 'Save Billing Changes'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

// ==================== COMPONENT: EditableAmountCell ====================

const EditableAmountCell = ({ userId, initialAmount, onUpdateAmount }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [currentAmount, setCurrentAmount] = useState(initialAmount);

    useEffect(() => {
        setCurrentAmount(typeof initialAmount === 'number' ? initialAmount : 0);
    }, [initialAmount]);

    const handleSave = async () => {
        const newAmount = parseInt(currentAmount, 10) || 0;
        await onUpdateAmount(userId, newAmount);
        setIsEditing(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleSave();
        } else if (e.key === 'Escape') {
            setCurrentAmount(initialAmount); 
            setIsEditing(false);
        }
    };

    if (isEditing) {
        return (
            <div className="flex items-center space-x-1 relative">
                <input
                    type="number"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={() => setIsEditing(false)} 
                    className="w-24 text-right border border-red-400 rounded p-1 text-sm font-bold bg-red-100 focus:ring-red-500 focus:border-red-500"
                    autoFocus
                />
                <button 
                    onClick={handleSave} 
                    className="p-1 text-green-600 hover:text-green-800" 
                    title="Save Adjustment"
                >
                    <Save className="w-4 h-4" />
                </button>
                <button 
                    onClick={() => { setCurrentAmount(initialAmount); setIsEditing(false); }} 
                    className="p-1 text-red-600 hover:text-red-800" 
                    title="Cancel"
                >
                    <XCircle className="w-4 h-4" />
                </button>
            </div>
        );
    }

    return (
        <button
            onClick={() => setIsEditing(true)}
            className="w-full text-right font-semibold text-red-600 hover:bg-red-50 transition-colors p-1 rounded block"
            title="Click to quickly edit Old Pending Amount"
        >
            {formatINR(initialAmount)}
        </button>
    );
};

// ==================== COMPONENT: DashboardOverview ====================

const DashboardOverview = ({ users, plans }) => {
    const totalRevenue = useMemo(() => {
        return users
            .filter(u => u.payment_status === 'Verified')
            .reduce((acc, u) => {
                const plan = plans.find(p => p.id === u.broadband_plan_id);
                return acc + (plan ? plan.price : 0);
            }, 0);
    }, [users, plans]);
        
    const totalOldDebt = useMemo(() => {
        return users.reduce((acc, u) => acc + (u.old_pending_amount || 0), 0);
    }, [users]);
    
    const totalPendingCollection = useMemo(() => {
        return users
            .filter(u => u.payment_status === 'Pending')
            .reduce((acc, u) => {
                const plan = plans.find(p => p.id === u.broadband_plan_id);
                const planCharge = plan ? plan.price : 0;
                const oldDebt = u.old_pending_amount || 0;
                return acc + planCharge + oldDebt;
            }, 0);
    }, [users, plans]);

    const stats = [
        { title: 'Total Users (Grahak)', value: users.length, icon: Users, color: 'bg-indigo-100' },
        { title: 'Pending Payments (Count)', value: users.filter(u => u.payment_status === 'Pending').length, icon: Clock, color: 'bg-yellow-100' },
        { title: 'Monthly Revenue (Verified)', value: formatINR(totalRevenue), icon: DollarSign, color: 'bg-green-100' },
        { 
            title: 'Total Pending Collection (Current Dues)', 
            value: formatINR(totalPendingCollection), 
            icon: BarChart3, 
            color: 'bg-orange-100' 
        },
        { title: 'Total Old Debt (Carry-Forward)', value: formatINR(totalOldDebt), icon: CreditCard, color: 'bg-red-100' }
    ];

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-800">4You Broadband Dashboard - Command Center</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                {stats.map((s, i) => <Card key={i} title={s.title} value={s.value} icon={s.icon} colorClass={s.color} />)}
            </div>
            {totalPendingCollection > 0 && (
                <div className="bg-orange-50 p-4 rounded-lg border border-orange-200 text-sm text-orange-800">
                    <p className="font-semibold">Collection Alert:</p>
                    <p>
                        The total amount currently due is <span className="font-extrabold">{formatINR(totalPendingCollection)}</span>.
                        That's a lot of chai money waiting to come home! Send the collection eagles!
                    </p>
                </div>
            )}
        </div>
    );
};

// ==================== COMPONENT: UsersTab ====================

const UsersTab = ({ users, plans, setUsers }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('All');
    const [currentPage, setCurrentPage] = useState(1);
    const [modalOpen, setModalOpen] = useState(false);
    const [billingModalOpen, setBillingModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedUserForAvatar, setSelectedUserForAvatar] = useState(null); 
    
    const itemsPerPage = 5;

    const handleSaveUser = async (data) => {
        const docUrl = data.document_url?.trim() || null; 
        
        try {
            if (selectedUser) {
                await api.put(`/users/${selectedUser.id}`, { ...data, document_url: docUrl });
                const response = await api.get('/users');
                setUsers(response.data);
            } else {
                await api.post('/users', { ...data, document_url: docUrl });
                const response = await api.get('/users');
                setUsers(response.data);
            }
            setModalOpen(false);
        } catch (error) {
            alert(error.response?.data?.detail || 'Failed to save user');
        }
    };

    const handleDeleteUser = async (userId) => {
        const confirmed = window.confirm('Are you sure you want to permanently delete this user? This action cannot be undone.');
        if (confirmed) {
            try {
                await api.delete(`/users/${userId}`);
                const response = await api.get('/users');
                setUsers(response.data);
            } catch (error) {
                alert(error.response?.data?.detail || 'Failed to delete user');
            }
        }
    };

    const handleUpdateOldPending = useCallback(async (userId, newAmount) => {
        try {
            await api.put(`/users/${userId}/old-pending`, { old_pending_amount: newAmount });
            const response = await api.get('/users');
            setUsers(response.data);
        } catch (error) {
            alert(error.response?.data?.detail || 'Failed to update pending amount');
        }
    }, [setUsers]);

    const handleUpdateBilling = useCallback(async (userId, newPlanId, newPaymentStatus, newOldPendingAmount, customDueDate) => {
        let updatedDueDate;
        
        if (newPaymentStatus === 'Verified') {
            updatedDueDate = 'Paid';
        } else {
            updatedDueDate = customDueDate;
        }

        try {
            await api.put(`/users/${userId}/billing`, {
                broadband_plan_id: newPlanId,
                payment_status: newPaymentStatus,
                old_pending_amount: newOldPendingAmount,
                payment_due_date: updatedDueDate
            });
            const response = await api.get('/users');
            setUsers(response.data);
            setBillingModal(false);
        } catch (error) {
            alert(error.response?.data?.detail || 'Failed to update billing');
        }
    }, [setUsers]);

    const handleAvatarClick = (user) => {
        setSelectedUserForAvatar(user);
    };

    const filteredUsers = useMemo(() => {
        const lowerCaseSearch = searchTerm.toLowerCase();

        const usersWithPlanName = users.map(u => ({
            ...u,
            planName: plans.find(p => p.id === u.broadband_plan_id)?.name.toLowerCase() || ''
        }));

        return usersWithPlanName.filter(u => {
            const matchesSearch = u.name.toLowerCase().includes(lowerCaseSearch) || 
                                  u.phone.includes(lowerCaseSearch) || 
                                  u.address.toLowerCase().includes(lowerCaseSearch) ||
                                  (u.email && u.email.toLowerCase().includes(lowerCaseSearch)) ||
                                  u.id.toLowerCase().includes(lowerCaseSearch) || 
                                  (u.cs_id && u.cs_id.toLowerCase().includes(lowerCaseSearch)) || 
                                  u.planName.includes(lowerCaseSearch);
            
            const matchesStatus = filterStatus === 'All' || u.payment_status === filterStatus;
            
            return matchesSearch && matchesStatus;
        });
    }, [users, searchTerm, filterStatus, plans]);

    const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
    const paginatedUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterStatus]);

    const PaginationControls = () => (
        <div className="px-4 md:px-6 py-4 border-t border-gray-100 flex justify-between items-center bg-gray-50">
            <span className="text-xs text-gray-500">
                Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredUsers.length)} of {filteredUsers.length} users
            </span>
            <div className="flex space-x-2">
                <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                    <ChevronLeft className="w-5 h-5 text-gray-600" />
                </button>
                <span className="px-3 py-1 text-sm font-medium text-gray-700 bg-white rounded border border-gray-200">
                    {currentPage}
                </span>
                <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                    <ChevronRight className="w-5 h-5 text-gray-600" />
                </button>
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center flex-wrap gap-3">
                <h2 className="text-2xl font-bold text-gray-800">Broadband User List (Grahak Suchi)</h2>
                <button 
                    onClick={() => { setSelectedUser(null); setModalOpen(true); }}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg flex items-center hover:bg-indigo-700 shadow-sm transition-all"
                >
                    <Plus className="w-4 h-4 mr-2" /> New Connection
                </button>
            </div>

            <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 text-gray-400 w-5 h-5" />
                    <input 
                        type="text" 
                        placeholder="Search by Name, Mobile, Address, Email, Plan Name, or CS ID..." 
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                    />
                </div>
                <div className="flex items-center space-x-2 min-w-[200px]">
                    <Filter className="w-5 h-5 text-gray-400" />
                    <select
                        value={filterStatus}
                        onChange={e => setFilterStatus(e.target.value)}
                        className="p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-100 outline-none bg-white w-full"
                    >
                        <option value="All">All Payment Statuses</option>
                        <option value="Pending">Pending Payment</option>
                        <option value="Verified">Verified Payment</option>
                    </select>
                </div>
            </div>

            {/* MOBILE CARD VIEW */}
            <div className="md:hidden space-y-4">
                {paginatedUsers.length > 0 ? paginatedUsers.map(user => {
                    const plan = plans.find(p => p.id === user.broadband_plan_id);
                    const monthlyCharge = plan?.price || 0;
                    const totalDue = monthlyCharge + (user.old_pending_amount || 0);
                    const isOverdue = user.payment_status === 'Pending' && user.payment_due_date && user.payment_due_date < new Date().toISOString().split('T')[0];

                    return (
                    <div key={user.id} className="bg-white p-4 rounded-xl shadow-lg border border-gray-100 space-y-3">
                        <div className="flex justify-between items-start border-b pb-2">
                            <div className="flex items-center space-x-3">
                                <UserAvatar name={user.name} photo={user.photo} onClick={() => handleAvatarClick(user)} />
                                <h3 className="text-lg font-bold text-gray-900">{user.name}</h3>
                            </div>
                            <Badge type={user.status === 'Active' ? 'success' : 'error'}>{user.status}</Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-y-2 text-sm">
                            <p className="text-gray-500">Plan Charge:</p>
                            <p className="font-medium text-indigo-600">
                                {plan?.name} ({formatINR(monthlyCharge)})
                            </p>
                            
                            <p className="text-gray-500 font-medium">Payment Due Date:</p>
                            <p className={`font-semibold ${isOverdue ? 'text-red-600 font-extrabold' : 'text-gray-700'}`}>
                                {user.payment_due_date || 'N/A'}
                            </p>

                            <p className="text-gray-500 font-bold text-red-600">Old Pending:</p>
                            <p className="font-extrabold text-red-600">
                                {formatINR(user.old_pending_amount)}
                            </p>

                            <p className="text-gray-500 font-bold">Total Due:</p>
                            <p className="font-extrabold text-gray-900">
                                {formatINR(totalDue)}
                            </p>

                            <p className="text-gray-500">Payment:</p>
                            <Badge type={user.payment_status === 'Verified' ? 'success' : 'warning'}>{user.payment_status}</Badge>

                            <p className="text-gray-500">CS ID:</p>
                            <p className="font-mono text-xs text-gray-700">{user.cs_id}</p>

                            <p className="text-gray-500">Documents:</p>
                            <p className="text-xs text-indigo-600">
                                {user.documents?.length || 0} file{user.documents?.length !== 1 ? 's' : ''}
                            </p>
                        </div>

                        <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
                            <button 
                                onClick={() => { setSelectedUser(user); setBillingModal(true); }}
                                className="flex-1 text-xs font-bold border border-green-200 text-green-600 hover:bg-green-50 px-3 py-1.5 rounded transition-all"
                            >
                                BILLING & ADJUST
                            </button>
                            <button 
                                onClick={() => { setSelectedUser(user); setModalOpen(true); }} 
                                className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                                title="Edit User Details & Password"
                            >
                                <Edit2 className="w-4 h-4" />
                            </button>
                            <button 
                                onClick={() => handleDeleteUser(user.id)} 
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Delete User"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
                ) : (
                    <div className="p-8 text-center text-gray-500 bg-white rounded-xl shadow-lg border border-gray-100">
                        No users found matching the search criteria.
                    </div>
                )}
            </div>

            {/* DESKTOP TABLE VIEW */}
            <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                    <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 uppercase">
                        <tr>
                            <th className="px-6 py-3">Photo</th>
                            <th className="px-6 py-3 min-w-[200px]">User & Contact</th>
                            <th className="px-6 py-3">CS ID</th>
                            <th className="px-6 py-3">Broadband Plan (Charge)</th>
                            <th className="px-6 py-3 text-right text-red-600 font-bold">Old Pending Amount</th>
                            <th className="px-6 py-3 text-right font-bold text-gray-700">Total Due</th>
                            <th className="px-6 py-3">Payment Status</th>
                            <th className="px-6 py-3 font-bold text-indigo-700">Due Date</th>
                            <th className="px-6 py-3">Documents</th>
                            <th className="px-6 py-3">Account Status</th>
                            <th className="px-6 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {paginatedUsers.length > 0 ? paginatedUsers.map(user => {
                            const plan = plans.find(p => p.id === user.broadband_plan_id);
                            const monthlyCharge = plan?.price || 0;
                            const oldDebt = user.old_pending_amount || 0;
                            const totalDue = monthlyCharge + oldDebt;
                            
                            const isOverdue = user.payment_status === 'Pending' && user.payment_due_date && user.payment_due_date < new Date().toISOString().split('T')[0];
                            const dueDateClass = isOverdue ? 'font-extrabold text-red-600 bg-red-50 p-1 rounded-md' : 'font-medium text-gray-800';

                            return (
                                <tr key={user.id} className={`hover:bg-gray-50 transition-colors ${oldDebt > 0 ? 'bg-yellow-50/50' : ''} ${isOverdue ? 'border-l-4 border-red-500' : ''}`}>
                                    <td className="px-6 py-4">
                                        <UserAvatar name={user.name} photo={user.photo} onClick={() => handleAvatarClick(user)} />
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-gray-900">{user.name}</div>
                                        <div className="text-gray-500 text-xs">{user.email}</div>
                                        <div className="text-gray-400 text-xs mt-1 truncate max-w-xs">{user.address}</div>
                                    </td>
                                    <td className="px-6 py-4 font-mono text-gray-700 font-semibold">
                                        {user.cs_id}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-indigo-600 font-medium block">
                                            {plan?.name}
                                        </span>
                                        <span className="text-gray-500 text-xs">{formatINR(monthlyCharge)}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <EditableAmountCell
                                            userId={user.id}
                                            initialAmount={oldDebt}
                                            onUpdateAmount={handleUpdateOldPending}
                                        />
                                    </td>
                                    <td className="px-6 py-4 text-right font-extrabold text-gray-900">
                                        {formatINR(totalDue)}
                                    </td>
                                    <td className="px-6 py-4">
                                        <Badge type={user.payment_status === 'Verified' ? 'success' : 'warning'}>{user.payment_status}</Badge>
                                    </td>
                                    
                                    <td className="px-6 py-4">
                                        <div className={dueDateClass}>
                                            {user.payment_due_date === 'Paid' ? 'Paid' : user.payment_due_date || 'N/A'}
                                        </div>
                                    </td>

                                    <td className="px-6 py-4">
                                        <div className="flex items-center space-x-2">
                                            <FileText className="w-4 h-4 text-gray-400" />
                                            <span className="text-sm text-gray-900">
                                                {user.documents?.length || 0}
                                            </span>
                                        </div>
                                    </td>
                                    
                                    <td className="px-6 py-4">
                                        <Badge type={user.status === 'Active' ? 'success' : 'error'}>{user.status}</Badge>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end items-center space-x-2">
                                            <button 
                                                onClick={() => { setSelectedUser(user); setBillingModal(true); }}
                                                className="text-green-600 hover:text-green-800 text-[10px] font-bold border border-green-200 hover:border-green-400 px-2 py-1 rounded transition-all"
                                                title="Adjust Billing & Plan"
                                            >
                                                BILLING
                                            </button>
                                            <button 
                                                onClick={() => { setSelectedUser(user); setModalOpen(true); }} 
                                                className="p-1 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                                                title="Edit User Details & Password"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button 
                                                onClick={() => handleDeleteUser(user.id)} 
                                                className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                                title="Delete User"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        }) : (
                            <tr>
                                <td colSpan="11" className="px-6 py-8 text-center text-gray-500">
                                    No users found matching the search criteria.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && <PaginationControls />}

            {modalOpen && (
                <UserFormModal 
                    isOpen={modalOpen} 
                    onClose={() => setModalOpen(false)} 
                    user={selectedUser} 
                    onSave={handleSaveUser} 
                />
            )}

            {billingModalOpen && (
                <BillingAdjustmentModal
                    isVisible={billingModalOpen} 
                    onClose={() => setBillingModal(false)}
                    user={selectedUser}
                    plans={plans}
                    onUpdate={handleUpdateBilling}
                />
            )}
            
            {selectedUserForAvatar && (
                <AvatarModal
                    isOpen={!!selectedUserForAvatar}
                    onClose={() => setSelectedUserForAvatar(null)}
                    user={selectedUserForAvatar}
                />
            )}
        </div>
    );
};

// Continue in next message with PlansTab and App component...
// ... Previous code continues ...

// ==================== COMPONENT: PlanFormModal ====================

const PlanFormModal = ({ isOpen, onClose, plan, onSave }) => {
    const [formData, setFormData] = useState({
        name: plan?.name || '',
        price: plan?.price || 0,
        speed: plan?.speed || '',
        data_limit: plan?.data_limit || '',
        commitment: plan?.commitment || '',
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (plan) {
             setFormData({
                name: plan.name || '',
                price: plan.price || 0,
                speed: plan.speed || '',
                data_limit: plan.data_limit || '',
                commitment: plan.commitment || '',
            });
        }
    }, [plan]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: name === 'price' ? parseInt(value, 10) || 0 : value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await onSave(formData);
        } finally {
            setIsSubmitting(false);
        }
    };

    const isEditMode = !!plan;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={isEditMode ? `Edit Plan: ${plan.name}` : 'Create New Broadband Plan'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Plan Name" name="name" value={formData.name} onChange={handleChange} required />
                <Input label="Monthly Price (INR)" name="price" value={formData.price} onChange={handleChange} required type="number" min="0" />
                <Input label="Speed (e.g., 100 Mbps)" name="speed" value={formData.speed} onChange={handleChange} required />
                <Input label="Data Limit (e.g., Unlimited, 500 GB)" name="data_limit" value={formData.data_limit} onChange={handleChange} required />
                <Input label="Commitment (e.g., 3 Months, 1 Year)" name="commitment" value={formData.commitment} onChange={handleChange} required />
                
                <div className="flex justify-end pt-4 border-t border-gray-100">
                    <button 
                        type="submit"
                        disabled={isSubmitting}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all font-medium disabled:opacity-50"
                    >
                        {isSubmitting ? 'Saving...' : (isEditMode ? 'Save Plan Changes' : 'Create Plan')}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

// ==================== COMPONENT: PlansTab ====================

const PlansTab = ({ plans, setPlans }) => {
    const [modalOpen, setModalOpen] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState(null);

    const handleSavePlan = async (data) => {
        try {
            if (selectedPlan) {
                await api.put(`/plans/${selectedPlan.id}`, data);
            } else {
                await api.post('/plans', data);
            }
            const response = await api.get('/plans');
            setPlans(response.data);
            setModalOpen(false);
        } catch (error) {
            alert(error.response?.data?.detail || 'Failed to save plan');
        }
    };

    const handleDeletePlan = async (planId) => {
        const confirmed = window.confirm('Are you sure you want to delete this plan? This will not affect existing users until they change their plan.');
        if (confirmed) {
            try {
                await api.delete(`/plans/${planId}`);
                const response = await api.get('/plans');
                setPlans(response.data);
            } catch (error) {
                alert(error.response?.data?.detail || 'Failed to delete plan');
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-800">Broadband Plans Management (Yojana Prabandhan)</h2>
                <button 
                    onClick={() => { setSelectedPlan(null); setModalOpen(true); }}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center hover:bg-green-700 shadow-sm transition-all"
                >
                    <Plus className="w-4 h-4 mr-2" /> Add New Plan
                </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {plans.map(plan => (
                    <div key={plan.id} className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 hover:shadow-xl transition-shadow">
                        <div className="flex justify-between items-start">
                            <h3 className="text-xl font-bold text-indigo-700">{plan.name}</h3>
                            <Badge type="info">{plan.speed}</Badge>
                        </div>
                        <p className="text-3xl font-extrabold text-gray-900 mt-2">
                            {formatINR(plan.price)}<span className="text-sm font-medium text-gray-500">/mo</span>
                        </p>
                        <ul className="text-sm text-gray-600 space-y-1 mt-4 list-disc pl-5">
                            <li>{plan.data_limit} Data Limit</li>
                            <li>{plan.commitment} commitment</li>
                        </ul>
                        <div className="flex justify-end space-x-2 mt-4 pt-4 border-t border-gray-100">
                            <button 
                                onClick={() => { setSelectedPlan(plan); setModalOpen(true); }}
                                className="p-1 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                                title="Edit Plan"
                            >
                                <Edit2 className="w-4 h-4" />
                            </button>
                            <button 
                                onClick={() => handleDeletePlan(plan.id)}
                                className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Delete Plan"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {modalOpen && (
                <PlanFormModal
                    isOpen={modalOpen}
                    onClose={() => setModalOpen(false)}
                    plan={selectedPlan}
                    onSave={handleSavePlan}
                />
            )}
        </div>
    );
};

// ==================== COMPONENT: AdminPortalContent ====================

const AdminPortalContent = ({ onLogout, adminEmail }) => {
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [users, setUsers] = useState([]);
    const [plans, setPlans] = useState([]);
    const [activeTab, setActiveTab] = useState('dashboard');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [usersRes, plansRes] = await Promise.all([
                    api.get('/users'),
                    api.get('/plans')
                ]);
                setUsers(usersRes.data);
                setPlans(plansRes.data);
            } catch (error) {
                console.error('Failed to fetch data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const tabs = [
        { id: 'dashboard', name: 'Dashboard Overview' },
        { id: 'users', name: 'User Management' },
        { id: 'plans', name: 'Plans & Pricing' },
    ];

    const renderContent = () => {
        if (loading) {
            return (
                <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
                        <p className="mt-4 text-gray-600">Loading data...</p>
                    </div>
                </div>
            );
        }

        switch (activeTab) {
            case 'dashboard':
                return <DashboardOverview users={users} plans={plans} />;
            case 'users':
                return <UsersTab users={users} plans={plans} setUsers={setUsers} />;
            case 'plans':
                return <PlansTab plans={plans} setPlans={setPlans} />;
            default:
                return <DashboardOverview users={users} plans={plans} />;
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-8 font-['Inter']">
            <header className="mb-8 border-b border-gray-200 pb-4 flex justify-between items-center flex-wrap gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-indigo-800 tracking-tight">
                        4You Broadband Admin Portal
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Management Hub for India's Fastest Network</p>
                </div>
                <div className="flex items-center space-x-3">
                    <button
                        onClick={() => setIsPasswordModalOpen(true)}
                        className="px-3 py-2 bg-yellow-500 text-gray-900 rounded-lg flex items-center hover:bg-yellow-600 transition-colors shadow-md text-sm font-medium"
                    >
                        <KeyRound className="w-4 h-4 mr-2" /> Change Password
                    </button>

                    <button 
                        onClick={onLogout}
                        className="px-4 py-2 bg-red-500 text-white rounded-lg flex items-center hover:bg-red-600 transition-colors shadow-md text-sm font-medium"
                    >
                        <LogOut className="w-4 h-4 mr-2" /> Logout
                    </button>
                </div>
            </header>

            <nav className="mb-8">
                <div className="flex space-x-2 border-b border-gray-200 overflow-x-auto whitespace-nowrap">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-4 py-2 text-sm font-medium transition-colors ${
                                activeTab === tab.id
                                    ? 'border-b-2 border-indigo-600 text-indigo-600'
                                    : 'text-gray-500 hover:text-indigo-600 hover:border-gray-300'
                            }`}
                        >
                            {tab.name}
                        </button>
                    ))}
                </div>
            </nav>

            <main className="max-w-7xl mx-auto">
                {renderContent()}
            </main>
            
            <ChangePasswordModal
                isOpen={isPasswordModalOpen}
                onClose={() => setIsPasswordModalOpen(false)}
                adminEmail={adminEmail}
            />
        </div>
    );
};

// ==================== COMPONENT: App (Main Entry Point) ====================

const App = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [adminEmail, setAdminEmail] = useState('');

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            api.get('/auth/me')
                .then(res => {
                    setAdminEmail(res.data.email);
                    setIsLoggedIn(true);
                })
                .catch(() => {
                    localStorage.removeItem('token');
                });
        }
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setIsSubmitting(true);

        try {
            const response = await api.post('/auth/login', { email, password });
            localStorage.setItem('token', response.data.access_token);
            setAdminEmail(email);
            setIsLoggedIn(true);
        } catch (err) {
            setError(err.response?.data?.detail || 'Authentication Failed: Username or password is incorrect.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        setIsLoggedIn(false);
        setEmail('');
        setPassword('');
        setAdminEmail('');
    };

    if (isLoggedIn) {
        return <AdminPortalContent onLogout={handleLogout} adminEmail={adminEmail} />;
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-indigo-50 p-4 font-['Inter']">
            <div className="bg-white p-6 sm:p-10 rounded-xl shadow-2xl w-full max-w-sm border-t-8 border-indigo-600">
                <div className="text-center mb-8">
                    <Wifi className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
                    <h1 className="text-2xl font-extrabold text-gray-900">
                        4You Broadband Admin Portal
                    </h1>
                    <p className="text-xs text-gray-500 mt-1">
                        Sign in to the Command Center
                    </p>
                </div>

                <form className="space-y-6" onSubmit={handleLogin}>
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                            Email Address
                        </label>
                        <div className="mt-1 relative rounded-lg shadow-sm">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <User className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={isSubmitting}
                                placeholder="admin@4you.com"
                                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-colors"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                            Password
                        </label>
                        <div className="mt-1 relative rounded-lg shadow-sm">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Lock className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={isSubmitting}
                                placeholder="Enter Admin Password"
                                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-colors"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg flex items-center space-x-2 text-sm" role="alert">
                            <XCircle className="w-5 h-5 flex-shrink-0" />
                            <p>{error}</p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white transition-all duration-300 
                            ${isSubmitting 
                                ? 'bg-indigo-400 cursor-not-allowed' 
                                : 'bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 hover:shadow-lg'
                            }`}
                    >
                        {isSubmitting ? (
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        ) : (
                            <LogIn className="w-5 h-5 mr-2" />
                        )}
                        {isSubmitting ? 'Authenticating...' : 'Sign In'}
                    </button>
                    
                    <p className="mt-4 text-center text-xs text-gray-400">
                        Hint: Email: <span className="font-semibold text-gray-700">admin@4you.com</span>, Password: <span className="font-semibold text-gray-700">password123</span>
                    </p>
                </form>
            </div>
        </div>
    );
};

export default App;