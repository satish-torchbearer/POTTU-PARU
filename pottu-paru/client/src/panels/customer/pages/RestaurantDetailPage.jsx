import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useRestaurantDetail from '../../../hooks/useRestaurantDetail';
import useMenu from '../../../hooks/useMenu';
import MenuSection from '../components/MenuSection';
import FloatingCartBar from '../../../components/shared/FloatingCartBar';
import SkeletonCard from '../../../components/shared/SkeletonCard';
import DiningBookingModal from '../../../components/customer/DiningBookingModal';
import { auth, db } from '../../../firebase/config';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { useToast } from '../../../components/shared/Toast';
import { isRestaurantOpen, getRestaurantStatusString } from '../../../utils/restaurantUtils';

const RestaurantDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  
  const [dietaryFilter, setDietaryFilter] = useState('All');
  const [startingGroupOrder, setStartingGroupOrder] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDiningModal, setShowDiningModal] = useState(false);
  const [shareLink, setShareLink] = useState('');
  
  const { restaurant, loading: restLoading, error: restError } = useRestaurantDetail(id);
  const { menuByCategory, loading: menuLoading } = useMenu(id, dietaryFilter);
  
  const [activeOffers, setActiveOffers] = useState([]);
  React.useEffect(() => {
    if (!id) return;
    const fetchOffers = async () => {
      try {
        const q = query(collection(db, 'offers'), where('restaurantId', '==', id), where('isActive', '==', true));
        const snap = await getDocs(q);
        const fetched = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        const validOffers = fetched.filter(o => !o.autoExpiry || new Date(o.endDate) >= new Date());
        setActiveOffers(validOffers);
      } catch (err) {
        console.error("Failed to fetch offers", err);
      }
    };
    fetchOffers();
  }, [id]);

  const handleStartGroupOrder = async () => {
    if (!auth.currentUser) {
      toast.error('Please login to start a group order');
      navigate('/login');
      return;
    }
    
    setStartingGroupOrder(true);
    try {
      const token = Math.random().toString(36).substring(2, 8).toUpperCase();
      
      const cartData = {
        token,
        restaurantId: id,
        restaurantName: restaurant?.restaurantName || 'Restaurant',
        createdBy: auth.currentUser.uid,
        creatorName: auth.currentUser.displayName || 'Host',
        participants: [{
          userId: auth.currentUser.uid,
          name: auth.currentUser.displayName || 'Host',
          items: [],
          subtotal: 0,
          isPaid: false,
        }],
        status: 'open',
        paymentMode: 'host-pays',
        groupTotal: 0,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'groupCarts'), cartData);
      const link = `${window.location.origin}/group-order/${docRef.id}`;
      setShareLink(link);
      setShowShareModal(true);
      toast.success('Group order created!');
    } catch (err) {
      console.error('Failed to start group order:', err);
      toast.error('Failed to start group order. Please try again.');
    } finally {
      setStartingGroupOrder(false);
    }
  };

  if (restLoading) {
    return (
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 16px' }}>
        <div className="animate-shimmer" style={{ height: '300px', borderRadius: '16px', marginBottom: '24px' }} />
        <div className="animate-shimmer" style={{ height: '32px', width: '60%', borderRadius: '8px', marginBottom: '12px' }} />
        <div className="animate-shimmer" style={{ height: '16px', width: '40%', borderRadius: '6px' }} />
      </div>
    );
  }

  if (restError || !restaurant) {
    return (
      <div style={{
        maxWidth: 600,
        margin: '0 auto',
        padding: '120px 16px',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: '4rem', marginBottom: 20 }}>🍽️</div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1A1208', marginBottom: 12 }}>
          Restaurant Not Found
        </h2>
        <p style={{ color: '#5C5249', marginBottom: 28, fontSize: '0.9375rem', lineHeight: 1.6 }}>
          {restError || "We couldn't find the restaurant you're looking for."}
        </p>
        <button
          onClick={() => navigate('/restaurants')}
          style={{
            padding: '12px 24px',
            backgroundColor: '#E8640C',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            fontWeight: 600,
            cursor: 'pointer',
            fontFamily: 'inherit',
            fontSize: '0.9375rem',
          }}
        >Browse Restaurants</button>
      </div>
    );
  }

  const restName = restaurant.restaurantName || restaurant.name || 'Restaurant';
  const restImage = restaurant.bannerImage || restaurant.restaurantBanner || restaurant.coverImage || restaurant.image;
  const restLogo = restaurant.logoUrl || restaurant.restaurantLogo;
  const restCuisines = restaurant.cuisines || restaurant.cuisineTypes || [];
  const isOpen = isRestaurantOpen(restaurant);
  const statusInfo = getRestaurantStatusString(restaurant);

  return (
    <div style={{
      position: 'relative',
      paddingBottom: '80px',
      width: '100%',
      overflowX: 'hidden',
      backgroundColor: '#FAFAF8',
    }}>
      {/* ═══ HERO BANNER ═══ */}
      <div style={{
        position: 'relative',
        height: '300px',
        overflow: 'hidden',
        backgroundColor: '#1A1208',
      }}>
        {restImage ? (
          <img
            src={restImage}
            alt={restName}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.7,
            }}
          />
        ) : (
          <div style={{
            width: '100%',
            height: '100%',
            background: 'linear-gradient(135deg, #E8640C, #1A1208)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '5rem',
          }}>🍽️</div>
        )}

        {/* Gradient overlay */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(transparent 20%, rgba(26,18,8,0.85) 100%)',
        }} />

        {/* Text on hero */}
        <div style={{
          position: 'absolute',
          bottom: '24px',
          left: '24px',
          right: '24px',
          color: 'white',
        }}>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <span style={{
              backgroundColor: statusInfo.color,
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '4px 14px',
              borderRadius: '9999px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.2)'
            }}>{statusInfo.message}</span>
            {restaurant.deliveryTime && (
              <span style={{
                backgroundColor: 'rgba(255,255,255,0.2)',
                fontSize: '0.7rem',
                fontWeight: 600,
                padding: '3px 12px',
                borderRadius: '9999px',
              }}>🕐 {restaurant.deliveryTime} min</span>
            )}
            {restaurant.hasGreenBadge && (
              <span style={{
                backgroundColor: 'rgba(45,106,79,0.8)',
                fontSize: '0.7rem',
                fontWeight: 600,
                padding: '3px 12px',
                borderRadius: '9999px',
              }}>🌿 Eco Certified</span>
            )}
          </div>

          <h1 style={{
            fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
            fontWeight: 800,
            margin: '0 0 8px',
            textShadow: '0 2px 8px rgba(0,0,0,0.5)',
            lineHeight: 1.15,
          }}>{restName}</h1>

          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '12px',
            fontSize: '0.875rem',
            opacity: 0.95,
            fontWeight: 500,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ color: '#F5A623' }}>⭐</span>
              <span style={{ fontWeight: 700 }}>{(restaurant.rating || 0).toFixed(1)}</span>
              <span style={{ opacity: 0.7 }}>({restaurant.totalRatings || 0})</span>
            </div>
            <span style={{ opacity: 0.4 }}>•</span>
            <div style={{ opacity: 0.9 }}>{restCuisines.join(', ') || 'Multi-Cuisine'}</div>
          </div>
        </div>
      </div>

      {/* ═══ CONTENT ═══ */}
      <div style={{
        width: '100%',
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '24px 16px',
        boxSizing: 'border-box',
        display: 'grid',
        gridTemplateColumns: window.innerWidth < 1024 ? '1fr' : '1fr 340px',
        gap: '24px',
        alignItems: 'start',
      }}>
        {/* LEFT: Main Content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

          {/* Active Offers */}
          {activeOffers.length > 0 && (
            <section>
              <h3 style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                color: '#1A1208',
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}>
                🎟️ Active Offers
              </h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: window.innerWidth < 768 ? '1fr' : '1fr 1fr',
                gap: '12px',
              }}>
                {activeOffers.map(offer => (
                  <div key={offer.id} style={{
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', flexWrap: 'wrap' }}>
                        <span style={{
                          backgroundColor: '#DC2626',
                          color: '#FFF',
                          fontSize: '0.6rem',
                          fontWeight: 800,
                          padding: '3px 8px',
                          borderRadius: '9999px',
                          textTransform: 'uppercase',
                        }}>{offer.offerType}</span>
                      </div>
                      <h4 style={{ fontSize: '0.9375rem', fontWeight: 800, color: '#991B1B', margin: '0 0 2px' }}>{offer.offerTitle}</h4>
                      <p style={{ fontSize: '0.8rem', color: '#B91C1C', margin: 0 }}>{offer.offerDescription}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#DC2626' }}>
                        {offer.discountType === 'Percentage' ? `${offer.offerValue}% OFF` :
                         offer.discountType === 'Flat Amount' ? `₹${offer.offerValue} OFF` :
                         offer.discountType === 'Free Item' ? 'FREE ITEM' :
                         `₹${offer.offerValue || offer.comboPrice} OFF`}
                      </div>
                      {offer.offerCode && (
                        <div style={{
                          border: '1px dashed #DC2626',
                          backgroundColor: '#FFF',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '0.8rem',
                          fontWeight: 800,
                          color: '#DC2626',
                          letterSpacing: '1px',
                          marginTop: '4px',
                        }}>{offer.offerCode}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Chef Profile */}
          {restaurant.chefProfile && restaurant.chefProfile.name && (
            <section style={{
              backgroundColor: '#FFF7ED',
              borderRadius: 16,
              padding: '20px 24px',
              border: '1px solid #FED7AA',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 16,
            }}>
              <img
                src={restaurant.chefProfileImage || restaurant.chefProfile?.photo || `https://ui-avatars.com/api/?name=${restaurant.chefProfile.name}&background=E8490F&color=fff`}
                alt={restaurant.chefProfile.name}
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid white',
                  flexShrink: 0,
                }}
              />
              <div>
                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#E8640C', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Meet Your Chef</div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1A1208', marginBottom: 4 }}>{restaurant.chefProfile.name}</h3>
                <p style={{ fontSize: '0.85rem', color: '#374151', marginBottom: 8, lineHeight: 1.5 }}>{restaurant.chefProfile.bio}</p>
                {restaurant.chefProfile.signatureDish && (
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: '#FFF',
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: '1px solid #FED7AA',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}>
                    🍲 Signature: {restaurant.chefProfile.signatureDish}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Kitchen Cam */}
          {restaurant.kitchenCamUrl && (
            <section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1A1208' }}>
                    {restaurant.isLive ? 'Live Kitchen' : 'Kitchen Preview'}
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: '#6B7280', marginTop: 4 }}>See exactly how your food is being made.</p>
                </div>
                <div style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  fontWeight: 700,
                  fontSize: '0.65rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  ...(restaurant.isLive
                    ? { backgroundColor: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA' }
                    : { backgroundColor: '#F3F4F6', color: '#6B7280', border: '1px solid #E5E7EB' }
                  ),
                }}>
                  {restaurant.isLive && <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#DC2626', display: 'inline-block' }} />}
                  {restaurant.isLive ? 'LIVE' : 'PREVIEW'}
                </div>
              </div>
              <div style={{
                width: '100%',
                aspectRatio: '16/9',
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid #E5E7EB',
                backgroundColor: '#111',
                position: 'relative',
              }}>
                <iframe
                  src={restaurant.kitchenCamUrl}
                  title="Kitchen Cam"
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </section>
          )}

          {/* Gallery Section */}
          {restaurant.galleryImages && restaurant.galleryImages.length > 0 && (
            <section>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208', marginBottom: 16 }}>📸 Restaurant Gallery</h3>
              <div style={{ 
                display: 'flex', 
                gap: '12px', 
                overflowX: 'auto', 
                paddingBottom: '12px',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none'
              }}>
                {restaurant.galleryImages.map((url, idx) => (
                  <div key={idx} style={{ flexShrink: 0, width: '220px', height: '150px', borderRadius: '16px', overflow: 'hidden', border: '1px solid #EDE8E0' }}>
                    <img 
                      src={url} 
                      alt={`Gallery ${idx}`} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                      onClick={() => window.open(url, '_blank')}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Menu */}
          <section>
            {menuLoading ? (
              <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
                <div style={{
                  width: 32,
                  height: 32,
                  border: '4px solid #E8640C',
                  borderTopColor: 'transparent',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                }} />
              </div>
            ) : (
              <MenuSection
                menuByCategory={menuByCategory}
                restaurantId={id}
                restaurantName={restName}
                activeDietary={dietaryFilter}
                onDietaryChange={setDietaryFilter}
                isRestaurantOpen={isOpen}
              />
            )}
          </section>
        </div>

        {/* RIGHT: Sidebar */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}>
          {/* Group order button */}
          <button
            onClick={handleStartGroupOrder}
            disabled={startingGroupOrder}
            style={{
              width: '100%',
              padding: '14px 16px',
              borderRadius: 14,
              border: 'none',
              background: 'linear-gradient(135deg, #7C3AED, #4F46E5)',
              color: '#FFF',
              fontWeight: 700,
              fontSize: '0.9375rem',
              cursor: startingGroupOrder ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: '0 4px 12px rgba(79,70,229,0.3)',
              fontFamily: 'inherit',
              opacity: startingGroupOrder ? 0.6 : 1,
              transition: 'all 0.2s',
            }}
          >
            {startingGroupOrder ? 'Starting...' : '👥 Start Group Order'}
          </button>

          {/* Book Dining button */}
          <button
            onClick={() => {
              if (!auth.currentUser) {
                toast.error('Please login to book a table');
                navigate('/login');
                return;
              }
              setShowDiningModal(true);
            }}
            style={{
              width: '100%',
              padding: '14px 16px',
              borderRadius: 14,
              border: '1px solid #1A1208',
              backgroundColor: 'transparent',
              color: '#1A1208',
              fontWeight: 700,
              fontSize: '0.9375rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontFamily: 'inherit',
              transition: 'all 0.2s',
            }}
          >
            🍽️ Book Dining
          </button>

          {/* About restaurant */}
          <div style={{
            backgroundColor: 'white',
            borderRadius: 14,
            padding: '20px',
            border: '1px solid #EDE8E0',
            position: 'sticky',
            top: '96px',
          }}>
            <h3 style={{
              fontSize: '0.9375rem',
              fontWeight: 700,
              color: '#1A1208',
              marginBottom: '14px',
            }}>About Restaurant</h3>
            <p style={{
              fontSize: '0.85rem',
              color: '#5C5249',
              lineHeight: 1.6,
              marginBottom: '16px',
            }}>{restaurant.description || 'No description available.'}</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '0.65rem', color: '#9C9189', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Opening Hours</div>
                <div style={{ color: isOpen ? '#059669' : '#DC2626', fontWeight: 700, fontSize: '0.85rem', marginBottom: 4 }}>
                  {statusInfo.message}
                </div>
                <div style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: '0.8rem' }}>
                  {restaurant.openingTime} – {restaurant.closingTime}
                  {restaurant.weeklyHoliday && restaurant.weeklyHoliday !== 'None' && ` • Holiday: ${restaurant.weeklyHoliday}`}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.65rem', color: '#9C9189', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Location</div>
                <div style={{ color: '#1A1208', fontWeight: 500, fontSize: '0.85rem', lineHeight: 1.5 }}>
                  {typeof restaurant.address === 'string'
                    ? restaurant.address
                    : `${restaurant.address?.street || ''}, ${restaurant.address?.city || ''} ${restaurant.address?.pincode || ''}`
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Group Order Share Modal */}
      {showShareModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 9998,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setShowShareModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFF',
              borderRadius: 20,
              padding: 32,
              maxWidth: 440,
              width: '100%',
              boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
              textAlign: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>🍕</div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1A1208', marginBottom: 8 }}>Group Order Created!</h2>
            <p style={{ color: '#6B7280', marginBottom: 24, fontSize: '0.875rem' }}>Share this link with friends to add their items</p>
            <div style={{
              backgroundColor: '#F3F4F6',
              padding: '12px 16px',
              borderRadius: 10,
              fontFamily: 'monospace',
              fontSize: '0.8rem',
              wordBreak: 'break-all',
              marginBottom: 16,
              color: '#1A1208',
            }}>
              {shareLink}
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(shareLink);
                toast.success('Link copied!');
              }}
              style={{
                width: '100%',
                padding: '12px 24px',
                backgroundColor: '#4F46E5',
                color: '#FFF',
                border: 'none',
                borderRadius: 12,
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'inherit',
                marginBottom: 12,
              }}
            >
              📋 Copy Link
            </button>
            <button
              onClick={() => { setShowShareModal(false); navigate(`/group-order/${shareLink.split('/group-order/')[1]}`); }}
              style={{
                width: '100%',
                padding: '12px 24px',
                backgroundColor: '#F3F4F6',
                color: '#1A1208',
                border: 'none',
                borderRadius: 12,
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              Go to Group Order →
            </button>
          </div>
        </div>
      )}

      <DiningBookingModal 
        isOpen={showDiningModal} 
        onClose={() => setShowDiningModal(false)} 
        restaurantId={id} 
        restaurantName={restName} 
        restaurantPhone={restaurant.phone || restaurant.contactNumber || ''}
      />

      <FloatingCartBar />

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
      `}</style>
    </div>
  );
};

export default RestaurantDetailPage;
