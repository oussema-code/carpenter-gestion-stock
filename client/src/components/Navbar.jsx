import React from 'react';

const Navbar = () => {
  return (
    <nav className="bg-white shadow-md border-b border-gray-200">
      <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <h1 className="text-xl font-semibold text-gray-800">
              Gestion Stock Carpenter
            </h1>
          </div>
          <div className="flex items-center space-x-4">
            {/* User menu, notifications, etc. */}
            <div className="text-sm text-gray-600">
              Welcome back!
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
