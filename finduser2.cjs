const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/vitaldrop');

// Try to find users collection directly
mongoose.connection.db.collection('users').findOne({email: 'vitaldrop.admin@example.com'}).then(user => {
  if (user) {
    console.log('USER FOUND in "users" collection:');
    console.log('  _id:', user._id);
    console.log('  Name:', user.name);
    console.log('  Email:', user.email);
    console.log('  Role:', user.role);
    console.log('  IsBlocked:', user.isBlocked);
    console.log('  Blood Group:', user.bloodGroup);
    console.log('  District:', user.district);
    console.log('  Upazila:', user.upazila);
    console.log('  Avatar:', user.avatar);
    console.log('  Created At:', user.createdAt);
    console.log('  Updated At:', user.updatedAt);
  } else {
    console.log('USER NOT FOUND in "users" collection');
  }
  process.exit(0);
}).catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});