from flask import Flask, render_template, request, jsonify, flash, redirect, url_for, session, abort, send_from_directory
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from flask_sqlalchemy import SQLAlchemy
from werkzeug.utils import secure_filename
from werkzeug.security import check_password_hash
from datetime import datetime
import os
import json
import uuid
from functools import wraps
from PIL import Image
import io

# Import models
from models import db, User, Land, Program, FAQ, Inquiry
from config import Config

# Initialize Flask app
app = Flask(__name__)
app.config.from_object(Config)

# Initialize extensions
db.init_app(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'
login_manager.login_message_category = 'warning'

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# Create upload folder
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not current_user.is_authenticated or current_user.role != 'admin':
            abort(403)
        return f(*args, **kwargs)
    return decorated_function

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']

def save_image(file, subfolder='lands'):
    """Save uploaded image with unique filename"""
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        unique_filename = f"{uuid.uuid4().hex}_{filename}"
        
        # Create subfolder if doesn't exist
        upload_path = os.path.join(app.config['UPLOAD_FOLDER'], subfolder)
        os.makedirs(upload_path, exist_ok=True)
        
        file_path = os.path.join(upload_path, unique_filename)
        file.save(file_path)
        
        # Optimize image
        try:
            img = Image.open(file_path)
            if img.mode in ('RGBA', 'LA'):
                img = img.convert('RGB')
            
            # Resize if too large
            max_size = (1920, 1080)
            img.thumbnail(max_size, Image.Resampling.LANCZOS)
            img.save(file_path, 'JPEG', quality=85, optimize=True)
        except Exception as e:
            print(f"Image optimization failed: {e}")
        
        return f"uploads/{subfolder}/{unique_filename}"
    return None

# ============ PUBLIC ROUTES ============

@app.route('/')
def index():
    """Home page with 7+ sections"""
    featured_lands = Land.query.filter_by(is_featured=True, is_available=True)\
        .order_by(Land.created_at.desc()).limit(6).all()
    
    active_programs = Program.query.filter_by(status='active')\
        .order_by(Program.created_at.desc()).limit(4).all()
    
    featured_programs = Program.query.filter_by(is_featured=True)\
        .order_by(Program.created_at.desc()).limit(3).all()
    
    stats = {
        'total_lands': Land.query.filter_by(is_available=True).count(),
        'total_programs': Program.query.filter_by(status='active').count(),
        'success_stories': 1250,  # Could be from database
        'partner_farms': 89
    }
    
    return render_template('index.html',
                         featured_lands=featured_lands,
                         active_programs=active_programs,
                         featured_programs=featured_programs,
                         stats=stats)

@app.route('/lands')
def lands():
    """Lands listing with filtering"""
    page = request.args.get('page', 1, type=int)
    location = request.args.get('location', '')
    size_min = request.args.get('size_min', 0, type=float)
    size_max = request.args.get('size_max', 10000, type=float)
    price_min = request.args.get('price_min', 0, type=float)
    price_max = request.args.get('price_max', 10000000, type=float)
    sort_by = request.args.get('sort', 'newest')
    
    query = Land.query.filter_by(is_available=True)
    
    # Apply filters
    if location:
        query = query.filter(Land.location.ilike(f'%{location}%'))
    
    if size_min > 0 or size_max < 10000:
        query = query.filter(Land.size.between(size_min, size_max))
    
    if price_min > 0 or price_max < 10000000:
        query = query.filter(Land.price.between(price_min, price_max))
    
    # Sorting
    if sort_by == 'price_low':
        query = query.order_by(Land.price.asc())
    elif sort_by == 'price_high':
        query = query.order_by(Land.price.desc())
    elif sort_by == 'size_large':
        query = query.order_by(Land.size.desc())
    elif sort_by == 'featured':
        query = query.filter_by(is_featured=True).order_by(Land.created_at.desc())
    else:
        query = query.order_by(Land.created_at.desc())
    
    # Pagination
    lands = query.paginate(
        page=page, 
        per_page=app.config['ITEMS_PER_PAGE'],
        error_out=False
    )
    
    # Get unique locations for filter dropdown
    locations = db.session.query(Land.location.distinct()).filter(Land.location.isnot(None)).all()
    
    return render_template('lands.html',
                         lands=lands,
                         locations=[l[0] for l in locations],
                         filters=request.args)

@app.route('/lands/<slug>')
def land_detail(slug):
    """Land detail page"""
    land = Land.query.filter_by(slug=slug).first_or_404()
    
    # Increment view count
    land.views += 1
    db.session.commit()
    
    # Get related lands
    related_lands = Land.query.filter(
        Land.location.ilike(f'%{land.location.split(",")[0]}%'),
        Land.id != land.id,
        Land.is_available == True
    ).limit(4).all()
    
    return render_template('land_detail.html',
                         land=land,
                         related_lands=related_lands)

@app.route('/programs')
def programs():
    """Programs listing"""
    program_type = request.args.get('type', '')
    status = request.args.get('status', 'active')
    
    query = Program.query
    
    if program_type:
        query = query.filter_by(program_type=program_type)
    
    if status:
        query = query.filter_by(status=status)
    
    programs_list = query.order_by(
        Program.is_featured.desc(),
        Program.start_date.desc()
    ).all()
    
    # Get program types
    program_types = db.session.query(Program.program_type.distinct())\
        .filter(Program.program_type.isnot(None)).all()
    
    return render_template('programs.html',
                         programs=programs_list,
                         program_types=[p[0] for p in program_types])

@app.route('/faqs')
def faqs():
    """FAQs page"""
    category = request.args.get('category', '')
    
    query = FAQ.query.filter_by(is_active=True)
    
    if category:
        query = query.filter_by(category=category)
    
    faqs_list = query.order_by(FAQ.display_order, FAQ.created_at.desc()).all()
    
    # Get categories
    categories = db.session.query(FAQ.category.distinct())\
        .filter(FAQ.is_active == True).all()
    
    return render_template('faqs.html',
                         faqs=faqs_list,
                         categories=[c[0] for c in categories])

@app.route('/contact', methods=['GET', 'POST'])
def contact():
    """Contact page"""
    if request.method == 'POST':
        name = request.form.get('name', '').strip()
        email = request.form.get('email', '').strip()
        phone = request.form.get('phone', '').strip()
        subject = request.form.get('subject', '').strip()
        message = request.form.get('message', '').strip()
        
        # Validation
        errors = []
        if not name:
            errors.append('Name is required')
        if not email or '@' not in email:
            errors.append('Valid email is required')
        if not subject:
            errors.append('Subject is required')
        if not message:
            errors.append('Message is required')
        
        if errors:
            for error in errors:
                flash(error, 'danger')
        else:
            # Create inquiry
            inquiry = Inquiry(
                name=name,
                email=email,
                phone=phone,
                subject=subject,
                message=message,
                ip_address=request.remote_addr,
                user_agent=request.user_agent.string
            )
            
            db.session.add(inquiry)
            db.session.commit()
            
            flash('Your message has been sent successfully! We will contact you soon.', 'success')
            return redirect(url_for('contact'))
    
    return render_template('contact.html')

# ============ API ENDPOINTS ============

@app.route('/api/lands')
def api_lands():
    """API for lands with filtering"""
    page = request.args.get('page', 1, type=int)
    location = request.args.get('location', '')
    size_min = request.args.get('size_min', 0, type=float)
    size_max = request.args.get('size_max', 10000, type=float)
    price_min = request.args.get('price_min', 0, type=float)
    price_max = request.args.get('price_max', 10000000, type=float)
    
    query = Land.query.filter_by(is_available=True)
    
    if location:
        query = query.filter(Land.location.ilike(f'%{location}%'))
    
    query = query.filter(Land.size.between(size_min, size_max))
    query = query.filter(Land.price.between(price_min, price_max))
    
    per_page = 12
    lands = query.order_by(Land.created_at.desc()).paginate(page=page, per_page=per_page)
    
    lands_data = []
    for land in lands.items:
        lands_data.append({
            'id': land.id,
            'title': land.title,
            'location': land.location,
            'size': land.size,
            'price': land.price,
            'description': land.description[:150] + '...' if len(land.description) > 150 else land.description,
            'image': url_for('static', filename=land.main_image) if land.main_image else url_for('static', filename='images/farm1.jpg'),
            'url': url_for('land_detail', slug=land.slug),
            'is_featured': land.is_featured
        })
    
    return jsonify({
        'success': True,
        'page': page,
        'per_page': per_page,
        'total': lands.total,
        'total_pages': lands.pages,
        'lands': lands_data
    })

# ============ ADMIN ROUTES ============

@app.route('/admin/login', methods=['GET', 'POST'])
def login():
    """Admin login"""
    if current_user.is_authenticated:
        return redirect(url_for('admin_dashboard'))
    
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        
        user = User.query.filter_by(username=username).first()
        
        if user and user.check_password(password) and user.is_active:
            login_user(user)
            user.last_login = datetime.utcnow()
            db.session.commit()
            
            flash('Logged in successfully!', 'success')
            return redirect(url_for('admin_dashboard'))
        else:
            flash('Invalid username or password', 'danger')
    
    return render_template('login.html')

@app.route('/admin/logout')
@login_required
def logout():
    """Admin logout"""
    logout_user()
    flash('You have been logged out.', 'info')
    return redirect(url_for('index'))

@app.route('/admin/dashboard')
@login_required
@admin_required
def admin_dashboard():
    """Admin dashboard"""
    stats = {
        'total_lands': Land.query.count(),
        'available_lands': Land.query.filter_by(is_available=True).count(),
        'total_programs': Program.query.count(),
        'active_programs': Program.query.filter_by(status='active').count(),
        'new_inquiries': Inquiry.query.filter_by(status='new').count(),
        'total_inquiries': Inquiry.query.count()
    }
    
    recent_lands = Land.query.order_by(Land.created_at.desc()).limit(5).all()
    recent_inquiries = Inquiry.query.order_by(Inquiry.created_at.desc()).limit(5).all()
    
    return render_template('admin/dashboard.html',
                         stats=stats,
                         recent_lands=recent_lands,
                         recent_inquiries=recent_inquiries)

@app.route('/admin/lands')
@login_required
@admin_required
def admin_lands():
    """Manage lands"""
    page = request.args.get('page', 1, type=int)
    search = request.args.get('search', '')
    
    query = Land.query
    
    if search:
        query = query.filter(
            Land.title.ilike(f'%{search}%') |
            Land.location.ilike(f'%{search}%') |
            Land.description.ilike(f'%{search}%')
        )
    
    lands = query.order_by(Land.created_at.desc()).paginate(
        page=page, per_page=20, error_out=False
    )
    
    return render_template('admin/lands.html', lands=lands)

@app.route('/admin/programs')
@login_required
@admin_required
def admin_programs():
    """Manage programs"""
    programs = Program.query.order_by(Program.created_at.desc()).all()
    return render_template('admin/programs.html', programs=programs)

# ============ ERROR HANDLERS ============

@app.errorhandler(404)
def not_found_error(error):
    return render_template('errors/404.html'), 404

@app.errorhandler(500)
def internal_error(error):
    db.session.rollback()
    return render_template('errors/500.html'), 500

# ============ HELPER ROUTES ============

@app.route('/uploads/<path:filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

@app.context_processor
def inject_now():
    return {'now': datetime.utcnow()}

# ============ DATABASE INIT ============

def init_db():
    """Initialize database with sample data"""
    with app.app_context():
        db.create_all()
        
        # Create admin user if doesn't exist
        if not User.query.first():
            admin = User(
                username='admin',
                email='admin@atfep.org',
                role='admin'
            )
            admin.set_password('admin123')
            db.session.add(admin)
            db.session.commit()
            print("Created admin user: admin / admin123")
        
        # Add sample lands if none exist
        if Land.query.count() == 0:
            lands = [
                Land(
                    title="Green Valley Organic Farm",
                    slug="green-valley-organic-farm",
                    location="Sacramento Valley, California",
                    size=120.5,
                    price=850000,
                    description="Prime organic farmland with established irrigation system and modern infrastructure. Perfect for organic vegetable production.",
                    soil_type="Loamy",
                    water_source="Well + River",
                    irrigation=True,
                    electricity=True,
                    is_featured=True,
                    created_by=1
                ),
                Land(
                    title="Rolling Hills Cattle Ranch",
                    slug="rolling-hills-cattle-ranch",
                    location="Texas Hill Country, Texas",
                    size=500.0,
                    price=3200000,
                    description="Expansive ranch land ideal for cattle grazing with natural water sources and multiple barns.",
                    soil_type="Clay Loam",
                    water_source="Natural Springs",
                    irrigation=False,
                    electricity=True,
                    is_featured=True,
                    created_by=1
                )
            ]
            
            for land in lands:
                db.session.add(land)
            
            db.session.commit()
            print("Added sample lands")

if __name__ == '__main__':
    init_db()
    app.run(debug=True, host='0.0.0.0', port=5000)