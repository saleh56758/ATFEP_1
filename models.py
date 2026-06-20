from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import os
import json

db = SQLAlchemy()

class User(UserMixin, db.Model):
    """Administrator model"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)
    is_active = db.Column(db.Boolean, default=True)
    role = db.Column(db.String(20), default='admin')
    
    # Relationships
    lands = db.relationship('Land', backref='creator', lazy='dynamic', cascade='all, delete-orphan')
    programs = db.relationship('Program', backref='creator', lazy='dynamic', cascade='all, delete-orphan')
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def __repr__(self):
        return f'<User {self.username}>'

class Land(db.Model):
    """Agricultural land listing"""
    __tablename__ = 'lands'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    slug = db.Column(db.String(220), unique=True, nullable=False)
    location = db.Column(db.String(200), nullable=False)
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    size = db.Column(db.Float, nullable=False)  # acres
    price = db.Column(db.Float, nullable=False)
    description = db.Column(db.Text, nullable=False)
    
    # Land characteristics
    soil_type = db.Column(db.String(100))
    water_source = db.Column(db.String(100))
    irrigation = db.Column(db.Boolean, default=False)
    electricity = db.Column(db.Boolean, default=False)
    road_access = db.Column(db.Boolean, default=True)
    
    # Images
    main_image = db.Column(db.String(300))
    gallery_images = db.Column(db.Text)  # JSON string of image paths
    
    # Status
    is_featured = db.Column(db.Boolean, default=False)
    is_available = db.Column(db.Boolean, default=True)
    
    # Metadata
    views = db.Column(db.Integer, default=0)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def get_gallery_images(self):
        import json
        if self.gallery_images:
            return json.loads(self.gallery_images)
        return []
    
    def add_gallery_image(self, image_path):
        images = self.get_gallery_images()
        images.append(image_path)
        self.gallery_images = json.dumps(images)
    
    def __repr__(self):
        return f'<Land {self.title}>'

class Program(db.Model):
    """Farming expansion program"""
    __tablename__ = 'programs'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    slug = db.Column(db.String(220), unique=True, nullable=False)
    description = db.Column(db.Text, nullable=False)
    detailed_description = db.Column(db.Text)
    
    # Program details
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date)
    duration = db.Column(db.String(100))  # e.g., "6 months"
    
    # Status and type
    program_type = db.Column(db.String(100))  # training, subsidy, equipment
    status = db.Column(db.String(20), default='active')  # active, upcoming, completed
    is_featured = db.Column(db.Boolean, default=False)
    
    # Requirements
    eligibility = db.Column(db.Text)
    requirements = db.Column(db.Text)
    benefits = db.Column(db.Text)
    
    # Contact
    contact_person = db.Column(db.String(100))
    contact_email = db.Column(db.String(120))
    contact_phone = db.Column(db.String(20))
    
    # Metadata
    image = db.Column(db.String(300))
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<Program {self.title}>'

class FAQ(db.Model):
    """Frequently Asked Questions"""
    __tablename__ = 'faqs'
    
    id = db.Column(db.Integer, primary_key=True)
    question = db.Column(db.String(300), nullable=False)
    answer = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(100), default='general')
    
    # Display order
    display_order = db.Column(db.Integer, default=0)
    is_active = db.Column(db.Boolean, default=True)
    
    # Metadata
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<FAQ {self.question[:50]}>'

class Inquiry(db.Model):
    """Contact form inquiries"""
    __tablename__ = 'inquiries'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(20))
    subject = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    
    # Status tracking
    status = db.Column(db.String(20), default='new')  # new, read, replied, closed
    assigned_to = db.Column(db.Integer, db.ForeignKey('users.id'))
    
    # Response
    admin_notes = db.Column(db.Text)
    replied_at = db.Column(db.DateTime)
    
    # Metadata
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    ip_address = db.Column(db.String(45))
    user_agent = db.Column(db.Text)
    
    def __repr__(self):
        return f'<Inquiry from {self.name}>'